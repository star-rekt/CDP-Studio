/** The panel: pick a campaign, build it, see what was substituted. */
type Card = { id: string; name: string; assets: number; updatedAt: string };

const $ = (id: string) => document.getElementById(id)!;
const send = (m: unknown) => parent.postMessage({ pluginMessage: m }, '*');

let cards: Card[] = [];

function paint() {
  const list = $('list');
  if (!cards.length) {
    list.innerHTML = '<p class="muted">No campaigns. Is the studio running? '
      + '<code>npm run dev</code> in sac-email-studio.</p>';
    return;
  }
  list.innerHTML = cards.map((c, i) =>
    `<label class="row"><input type="radio" name="s" value="${c.id}"${i ? '' : ' checked'}>`
    + `<span><b>${c.name}</b><i>${c.assets} assets</i></span></label>`).join('');
}

function chosen(): string | null {
  const el = document.querySelector('input[name=s]:checked') as HTMLInputElement | null;
  return el ? el.value : null;
}

$('refresh').onclick = () => { $('status').textContent = 'Looking…'; send({ kind: 'sessions' }); };
$('build').onclick = () => {
  const s = chosen();
  if (!s) return;
  ($('build') as HTMLButtonElement).disabled = true;
  send({ kind: 'build', session: s });
};

onmessage = (e: MessageEvent) => {
  const m = e.data.pluginMessage;
  if (!m) return;
  if (m.kind === 'sessions') { cards = m.sessions; paint(); $('status').textContent = ''; }
  if (m.kind === 'status') $('status').textContent = m.text;
  if (m.kind === 'failed') {
    ($('build') as HTMLButtonElement).disabled = false;
    $('status').innerHTML = `<span class="bad">${m.why}</span>`;
  }
  if (m.kind === 'done') {
    ($('build') as HTMLButtonElement).disabled = false;
    const swaps = m.swaps.length
      ? `<div class="swaps"><b>${m.swaps.length} font substitution(s)</b>`
        + m.swaps.map((s: string) => `<i>${s}</i>`).join('')
        + `<p class="muted">Install the face, or upload it as an organisation font in Figma.</p></div>`
      : '<p class="muted">Every face the campaign asked for was available.</p>';
    $('status').innerHTML = `<b>${m.frames} frames built</b> on “${m.page}”.${swaps}`;
  }
};

send({ kind: 'sessions' });
