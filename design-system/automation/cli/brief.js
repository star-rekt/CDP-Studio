// Parses a SAC campaign brief into the context the envelope needs.
// Deterministic and offline: no model tokens are spent reading a brief.

const FORMATS = {
  'HP Hero': { desktop: [1440, 920], mobile: [375, 680] },
  'GT': { desktop: [1414, 164], mobile: [375, 144] },
  'CB': { desktop: [1414, 239], mobile: [375, 200] },
  'CPLP Tile': { desktop: [1440, 480], mobile: [375, 160] },
  'PLP Badging': { desktop: [364, 100] },
  'PDP Badging': { desktop: [632, 108] },
  'Badging': { mobile: [375, 96] },
  'Email': { desktop: [1200, 826] },
  'Paid Social': { square: [1080, 1080], portrait: [1080, 1350], story: [1080, 1920] },
  'Affiliate Text Link': { desktop: [1516, 172] },
};

const field = (t, label) => {
  // "Label\nvalue" — the brief is a flat export, so the value is the next
  // non-empty line rather than something after a colon.
  const re = new RegExp('^' + label + '\\s*$\\n+([^\\n]+)', 'im');
  const m = t.match(re);
  return m ? m[1].trim() : null;
};
const after = (t, label) => {
  const re = new RegExp(label + '\\s*:?\\s*([^\\n]+)', 'i');
  const m = t.match(re);
  return m ? m[1].trim() : null;
};

function campaignType(t) {
  const st = (field(t, 'Sale Type') || '') + ' ' + (t.match(/^\s*(Flash Sale|Bump|Labor Day|Memorial Day)/im) || [''])[0];
  if (/flash/i.test(st)) return 'flash-sale';
  if (/bump/i.test(st)) return 'bump';
  if (/day sale|labor|memorial|lds/i.test(st)) return 'named-sale';
  return 'bump';
}

function parseBrief(text) {
  const t = text.replace(/\r/g, '');
  const code = field(t, 'Code') || after(t, 'Coupon Code');
  const offer = field(t, 'Offer') || (t.match(/extra\s+(\d+%\s*off)/i) || [])[1];
  const saleName = field(t, 'Sale Name');
  const dates = field(t, 'Dates') || after(t, 'Dates');

  const catBlock = (t.match(/^Categories\s*$\n+([^\n]+)/im) || [])[1] || '';
  const categories = catBlock.split(/,\s*/).map(s => s.trim()).filter(Boolean);

  const cplp = (t.match(/CPLP Text Links:([\s\S]*?)\n\s*\n/i) || [])[1] || '';
  const cplpLinks = cplp.split('\n').map(s => s.replace(/^[·\s]+/, '').trim()).filter(Boolean);

  // Site assets and their phases: a "HP Hero\nLaunch\nEnds Today" run.
  const siteBlock = (t.match(/Site Assets\s*\n([\s\S]*?)\n\s*Category\s*\n/i) || [])[1] || '';
  const lines = siteBlock.split('\n').map(s => s.trim()).filter(Boolean);
  const known = Object.keys(FORMATS).concat(['PLP/PDP Badging']);
  // The brief lists each placement twice: once as a bare inventory, then again
  // with its phases underneath. Merge on placement and union the phases,
  // otherwise every asset is planned twice.
  const byPlacement = new Map();
  let current = null;
  for (const l of lines) {
    const hit = known.find(k => k.toLowerCase() === l.toLowerCase());
    if (hit) {
      if (!byPlacement.has(hit)) byPlacement.set(hit, { placement: hit, phases: [] });
      current = byPlacement.get(hit);
    } else if (current && /^(Launch|Ends Today|Sustain|Ends Tomorrow|Final Hours)$/i.test(l)) {
      if (!current.phases.some(p => p.toLowerCase() === l.toLowerCase())) current.phases.push(l);
    }
  }
  const assets = [...byPlacement.values()];
  for (const a of assets) if (!a.phases.length) a.phases = ['Launch'];

  const channels = [];
  const chBlock = (t.match(/Channels Assets Requested:\s*\n([\s\S]*?)\n\s*CLAUDE INFO/i) || [])[1] || '';
  for (const l of chBlock.split('\n').map(s => s.trim()).filter(Boolean)) channels.push(l);

  const emails = [];
  const re = /^(E\d)\s*-\s*([\d/]+):\s*([^\n]+)/gim;
  let m;
  while ((m = re.exec(t))) emails.push({ id: m[1], date: m[2], phase: m[3].trim() });
  // Reported, never silently renumbered: a repeated id is a brief error and the
  // author has to say which send is which.
  const seenIds = {}, duplicateEmailIds = [];
  for (const e of emails) {
    if (seenIds[e.id]) duplicateEmailIds.push(e.id + ' (' + seenIds[e.id] + ' and ' + e.date + ')');
    seenIds[e.id] = e.date;
  }

  const creative = (t.match(/Creative Direction\s*\n([\s\S]*?)\n\s*\n/i) || [])[1] || '';

  return {
    code, offer, saleName, dates, campaignType: campaignType(t),
    categories, cplpLinks, assets, channels, emails, duplicateEmailIds,
    creativeDirection: creative.trim() || null,
    // Words the renderer must find in the Promo/Message component.
    words: { prefix: 'Extra', numeral: (offer || '').replace(/\D/g, '') || '20', unit: '%', suffix: 'Off', code },
  };
}

// Expands the parsed brief into the concrete frames to build.
function assetPlan(brief) {
  const out = [];
  for (const a of brief.assets) {
    const names = a.placement === 'PLP/PDP Badging' ? ['PLP Badging', 'PDP Badging'] : [a.placement];
    for (const n of names) {
      const f = FORMATS[n];
      if (!f) { out.push({ placement: n, phases: a.phases, size: null, unknownFormat: true }); continue; }
      for (const variant of Object.keys(f)) for (const phase of a.phases)
        out.push({ placement: n, variant, phase, size: f[variant] });
    }
  }
  if (brief.channels.some(c => /paid social/i.test(c)))
    for (const v of ['square', 'portrait', 'story'])
      out.push({ placement: 'Paid Social', variant: v, phase: 'Launch', size: FORMATS['Paid Social'][v] });
  if (brief.channels.some(c => /affiliate/i.test(c)))
    out.push({ placement: 'Affiliate Text Link', variant: 'desktop', phase: 'Launch', size: FORMATS['Affiliate Text Link'].desktop });
  for (const e of brief.emails)
    out.push({ placement: 'Email', variant: 'desktop', phase: e.phase, emailId: e.id, size: FORMATS.Email.desktop });
  return out;
}

module.exports = { parseBrief, assetPlan, FORMATS };
