// Resolves a measured value for a given campaign context.
//
// Two rules govern everything here:
//   1. A mismatched reference degrades precision, it never blocks. If the
//      per-type slice is too thin, resolution widens to the pool and says so.
//   2. Bimodal quantities are never averaged. The mean of two tight clusters
//      is a value no board has ever used.

const MIN_N = 3;          // below this a per-type slice is not trusted on its own
const SEED_BAND = 0.15;   // exploration band around a value seen only once

const clone = v => (v && typeof v === 'object') ? JSON.parse(JSON.stringify(v)) : v;

function note(value, source, extra) {
  return Object.assign({ value, source, widened: false, exact: true }, extra || {});
}

class Envelope {
  constructor(derived) {
    this.d = derived;
    this.inv = {};
    for (const i of derived.invariants) this.inv[i.id] = i;
    this.fam = {};
    for (const f of derived.lockupFamilies.families) this.fam[f.id] = f;
    this.demoted = {};
    for (const x of derived.demotedFromInvariant) this.demoted[x.id] = x;
    this.radius = {};
    for (const r of derived.cornerRadius.roles) this.radius[r.id] = r;
  }

  // --- invariants ---------------------------------------------------------
  invariant(id) {
    const i = this.inv[id];
    if (!i) return null;
    return note(i.value, 'invariant:' + id, { n: i.n, observed: clone(i.observed) });
  }

  // --- type-conditioned ---------------------------------------------------
  // Falls back to the pool rather than refusing when the type is unseen.
  byType(id, campaignType) {
    const x = this.demoted[id];
    if (!x) return null;
    const slice = x.byType && x.byType[campaignType];
    if (slice && (slice.n === undefined || slice.n >= MIN_N)) {
      return note(clone(slice), 'byType:' + id + '/' + campaignType, { n: slice.n });
    }
    const all = Object.keys(x.byType || {});
    const pooled = all.map(t => x.byType[t]).filter(s => s && typeof s === 'object' && 'min' in s);
    if (!pooled.length) {
      return note(clone(x.byType), 'pooled:' + id, {
        widened: true, exact: false,
        why: campaignType + ' has no measured slice; returning every observed type for a judgement call.',
      });
    }
    const min = Math.min(...pooled.map(s => s.min)), max = Math.max(...pooled.map(s => s.max));
    return note({ min, max, median: (min + max) / 2 }, 'pooled:' + id, {
      widened: true, exact: false,
      n: pooled.reduce((s, x) => s + (x.n || 0), 0),
      why: campaignType + ' is not in the corpus, or its slice is under n=' + MIN_N +
           '. Widened to the pooled range across ' + all.join(', ') + '.',
    });
  }

  // --- lockup -------------------------------------------------------------
  lockup(familyId) {
    const f = this.fam[familyId];
    if (!f) {
      return note(null, 'unknown-family', {
        widened: true, exact: false,
        why: familyId + ' is not in the corpus. Known: ' + Object.keys(this.fam).join(', ') +
             '. Pick the nearest by anatomy rather than failing.',
      });
    }
    // Only fontSize ratios are authorable. Ink ratios describe the rendered
    // result and diverge by 3x on a rotated part.
    return note(clone(f.ratios), 'lockup:' + familyId, {
      n: f.n, basis: 'fontSize', rotation: f.prefixRotation || 0,
      inkRatios: clone(f.inkRatios || null),
    });
  }

  // Cap height is keyed on (family, format), which is the correction the
  // measurements forced. Keying on format alone was the original error.
  capHeight(familyId, format) {
    const f = this.fam[familyId];
    const key = Array.isArray(format) ? format.join('x') : format;
    const table = f && f.capHeightByFormat;
    if (table && table[key]) {
      const [min, max] = table[key];
      if (min === max) {
        return note({ seed: min, band: SEED_BAND, min: min * (1 - SEED_BAND), max: min * (1 + SEED_BAND) },
          'capHeight:' + familyId + '/' + key,
          { n: 1, exact: false, why: 'Seen once. A single observation is a seed with an exploration band, not a bound.' });
      }
      return note({ min, max, median: (min + max) / 2 }, 'capHeight:' + familyId + '/' + key);
    }
    // Widen across the family's other formats before giving up on the family.
    if (table) {
      const all = Object.keys(table).map(k => table[k]);
      const min = Math.min(...all.map(v => v[0])), max = Math.max(...all.map(v => v[1]));
      return note({ min, max, median: (min + max) / 2 }, 'capHeight:' + familyId + '/any-format', {
        widened: true, exact: false,
        why: key + ' not measured for ' + familyId + '. Widened across its other formats: ' + Object.keys(table).join(', '),
      });
    }
    return note(null, 'capHeight:none', {
      widened: true, exact: false,
      why: 'No cap height measured for ' + familyId + '. Fall back to the offer dominance rule and set by eye.',
    });
  }

  // --- corner radius ------------------------------------------------------
  // Proportional to the object's own height, never to the frame.
  cornerRadius(role, ownHeight, opts) {
    const r = this.radius[role];
    if (!r) return note(null, 'unknown-radius-role', { widened: true, exact: false });
    if (r.observed && (r.observed.bimodal || r.observed.trimodal)) {
      // No default. Which cluster to use is a design choice and belongs in the
      // choice vector, not in this file.
      const pick = opts && opts.cluster;
      const clusters = Object.keys(r.observed).filter(k => k !== 'bimodal' && k !== 'trimodal');
      const c = pick && r.observed[pick];
      if (!c) {
        const options = {};
        for (const k of clusters) options[k] = { k: r.observed[k].k, radius: r.observed[k].k * ownHeight };
        return note(null, 'radius:' + role + '/undecided', {
          exact: false, needsChoice: 'cluster', clusters, options,
          why: pick
            ? 'Unknown cluster "' + pick + '". Choose one of: ' + clusters.join(', ')
            : 'Bimodal, and the choice is the designer\'s. Pass {cluster} — one of ' + clusters.join(', ') +
              '. The pooled mean ' + r.pooledMean + ' matches no board and must not be used as a default.',
        });
      }
      return note(c.k * ownHeight, 'radius:' + role + '/' + pick, {
        k: c.k, n: c.n, cluster: pick,
        why: 'Bimodal; picked the "' + pick + '" cluster. Never interpolate toward ' + r.pooledMean + '.',
      });
    }
    const k = r.observed.mean;
    return note(k * ownHeight, 'radius:' + role, {
      k, n: r.observed.n, exact: role === 'cta-pill',
      why: role === 'photo-tile'
        ? 'Weak correlation. Use this to pick ONE value for the board, then apply it to every photo.'
        : undefined,
    });
  }

  // --- offer dominance ----------------------------------------------------
  dominance(campaignType) {
    const x = this.d.offerDominanceByCampaignType[campaignType];
    if (!x) {
      return note(null, 'dominance:unmeasured', {
        widened: true, exact: false,
        why: campaignType + ' not measured. Known: ' +
             Object.keys(this.d.offerDominanceByCampaignType).filter(k => k !== 'verdict').join(', '),
      });
    }
    return note(x.derived, 'dominance:' + campaignType, { n: x.n, authored: x.authored, agrees: x.agrees });
  }


  // --- iteration ----------------------------------------------------------
  // Generates coherent, visibly distinct configurations rather than resolving
  // one value per variable.
  //
  // Two rules, both learned the hard way:
  //   - Iterate on STRUCTURAL axes only. Cap height's measured spread at one
  //     format is about 7%, so three samples of it produce three boards nobody
  //     can tell apart. Lockup family, archetype and plate treatment change the
  //     composition; ratios inside a band do not.
  //   - Each variant is a whole configuration observed together on a real
  //     board, not an independent draw per axis. Crossing axes freely produces
  //     combinations the published work never uses.
  variants(ctx, count) {
    count = count || 3;
    const type = ctx.campaignType;
    const fams = this.d.lockupFamilies.families;

    // Families actually seen on this campaign type, richest first.
    const typed = fams.filter(f => (f.observedIn || []).some(c => this._typeOf(c) === type));
    let pool = typed, widened = false;
    if (pool.length < count) { pool = fams.slice(); widened = true; }
    pool = pool.slice().sort((a, b) => (b.n || 0) - (a.n || 0));

    const plateClusters = this._plateClusters();
    // Archetypes the renderer can actually build. Iterating an axis the
    // renderer collapses produces variants that differ only on paper.
    const archetypes = (ctx.archetypes || ['collage', 'full-bleed', 'saturated-field', 'band']);
    const accents = this._accentsFor(type);

    const out = [];
    for (let i = 0; i < count && i < Math.max(pool.length, plateClusters.length); i++) {
      const f = pool[i % pool.length];
      out.push({
        index: i + 1,
        lockupFamily: f.id,
        lockupRatios: clone(f.ratios),
        prefixRotation: f.prefixRotation || 0,
        grain: /grain/i.test(f.grain || '') ? true : false,
        archetype: archetypes[i % archetypes.length],
        plateCluster: plateClusters[i % plateClusters.length],
        accent: accents[i % accents.length],
        capHeight: this.capHeight(f.id, ctx.format).value,
        provenance: 'family ' + f.id + ' (n=' + f.n + ', seen on ' + (f.observedIn || []).join(', ') + ')',
      });
    }
    this._separate(out);
    const report = this._distinctness(out);
    return {
      variants: out, widened,
      why: widened ? type + ' has only ' + typed.length + ' measured lockup famil' +
        (typed.length === 1 ? 'y' : 'ies') + '. Widened to the full corpus so three can still be produced.' : null,
      distinctness: report,
    };
  }

  _typeOf(campaign) {
    const c = this.d.corpus.byType;
    for (const t of Object.keys(c)) if (c[t].some(n => n.indexOf(campaign) === 0 || campaign.indexOf(n.split(' ')[0]) === 0)) return t;
    return null;
  }

  _plateClusters() {
    const r = this.radius['code-plate'];
    if (!r || !r.observed) return ['crisp'];
    return Object.keys(r.observed).filter(k => k !== 'bimodal' && k !== 'trimodal');
  }

  _accentsFor(type) {
    const a = this.demoted['accent-hue-by-surface'];
    const txt = (a && a.byType && a.byType[type]) || '';
    const all = ['#f14222', '#79ac41', '#d79503'];
    const found = (txt.match(/#[0-9a-f]{6}/g) || []);
    // One hue is not enough to separate three variants, so widen to the palette.
    return found.length >= 2 ? found : all;
  }

  // Rotate the secondary axes until every pair differs on at least two of
  // them. Without this, two variants can share a plate treatment and an accent
  // and differ only by lockup, which reads as the same board twice.
  _separate(vs) {
    const clusters = this._plateClusters();
    const accents = this._accentsFor(null);
    for (let i = 1; i < vs.length; i++) {
      for (let guard = 0; guard < clusters.length * accents.length; guard++) {
        const clash = vs.slice(0, i).some(p =>
          ['lockupFamily', 'archetype', 'plateCluster', 'accent'].filter(k => p[k] !== vs[i][k]).length < 2);
        if (!clash) break;
        vs[i].plateCluster = clusters[(clusters.indexOf(vs[i].plateCluster) + 1) % clusters.length];
        if (guard % clusters.length === clusters.length - 1) {
          vs[i].accent = accents[(accents.indexOf(vs[i].accent) + 1) % accents.length];
        }
      }
    }
  }

  // Two variants count as distinct only if they differ on at least two
  // structural axes. One axis apart is the "subtle difference" failure.
  _distinctness(vs) {
    const axes = ['lockupFamily', 'archetype', 'plateCluster', 'accent'];
    const pairs = [], tooClose = [];
    for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) {
      const diff = axes.filter(k => vs[i][k] !== vs[j][k]);
      pairs.push({ pair: [vs[i].index, vs[j].index], differsOn: diff });
      if (diff.length < 2) tooClose.push([vs[i].index, vs[j].index]);
    }
    return { pairs, tooClose, ok: tooClose.length === 0 };
  }
}

module.exports = { Envelope, MIN_N, SEED_BAND };
