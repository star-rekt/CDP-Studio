// Resolves an ENV literal for one campaign context, to be prepended to
// build-core.js. The build script stays a dumb interpreter: it reads ENV and
// holds no measured numbers of its own.

const { Envelope } = require('./envelope.js');

function emitEnv(derived, ctx) {
  const E = new Envelope(derived);
  const notes = [];
  const take = r => { if (r && r.widened) notes.push(r.source + ': ' + r.why); return r; };

  const plateH = take(E.byType('code-plate-height-ratio', ctx.campaignType));
  const plateW = E.invariant('code-plate-width-ratio');
  const plateR = E.cornerRadius('code-plate', 1, { cluster: ctx.plateCluster });
  const ctaR = E.cornerRadius('cta-pill', 1);
  const photoR = E.cornerRadius('photo-tile', 1);

  if (plateR.needsChoice) {
    notes.push('code-plate radius: ' + plateR.why);
  }

  const env = {
    campaignType: ctx.campaignType,
    plate: {
      widthRatio: plateW.value,
      heightRatio: plateH.value.median,
      // k against the plate's own height; the build multiplies at draw time.
      radiusK: plateR.k !== undefined ? plateR.k : null,
    },
    ctaRadiusK: ctaR.k,
    photoRadiusK: photoR.k,
    dominance: E.dominance(ctx.campaignType).value,
    provenance: {
      plateHeight: plateH.source + ' n=' + (plateH.n || 0),
      plateWidth: plateW.source + ' n=' + plateW.n,
      plateRadius: plateR.source,
      ctaRadius: ctaR.source + ' n=' + ctaR.n,
      photoRadius: photoR.source + ' n=' + photoR.n,
    },
    widened: notes,
  };
  return env;
}

const literal = env => 'const ENV=' + JSON.stringify(env) + ';';

module.exports = { emitEnv, literal };
