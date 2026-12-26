import { AUDIENCES, OPPORTUNITIES } from '../data/business.js';
import { $, $$ } from '../utils/helpers.js';
import { icon } from './icons.js';
import { openDialog, setupDialog, toast } from './dialog.js';

// The form writes a note, which the visitor sends from their own email. The site itself sends and stores nothing.
const dialog = document.getElementById('enquiry');
const DEMOS = { walk: 'An online walkthrough of this prototype', machine: 'A look at the pilot machine when it is ready' };
const TIMES = { now: 'As soon as possible', soon: 'In the next three months', later: 'Just exploring' };
const inbox = () => $('#contact-email').textContent.trim();
let kind = 'partner';

const option = (type, name, value, label, on) => `<label><input type="${type}" name="${name}" value="${value}" ${on ? 'checked' : ''}><span>${label}</span></label>`;

function compose() {
  const f = new FormData($('form', dialog)), who = AUDIENCES[f.get('who')][2];
  const picked = f.getAll('interest').map((id) => OPPORTUNITIES.find((o) => o.id === id).title.toLowerCase());
  const place = f.get('place').trim();
  const lines = ['Hello Scent-Station,', ''];
  if (kind === 'demo') lines.push(`We would like a demo: ${DEMOS[f.get('demo')].replace(/^A/, 'a')}.`);
  else lines.push(`We would like to talk about ${picked.length ? new Intl.ListFormat('en').format(picked) : 'working together'}.`);
  lines.push(`We are writing as ${who}.`);
  if (place) lines.push(`Where: ${place}.`);
  lines.push(`When: ${TIMES[f.get('when')].toLowerCase()}.`, '', 'What is the next step?');
  $('#enquiry-note').value = lines.join('\n');
  address();
}

/** Points both email buttons at the inbox, with the note as it reads now. */
function address() {
  const subject = encodeURIComponent(kind === 'demo' ? 'Scent-Station demo request' : 'Partnering with Scent-Station'), body = encodeURIComponent($('#enquiry-note').value);
  $('[data-mail]', dialog).href = `mailto:${inbox()}?subject=${subject}&body=${body}`;
  $('[data-gmail]', dialog).href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(inbox())}&su=${subject}&body=${body}`;
}

export function openEnquiry(type, { audience, interests = [] } = {}) {
  kind = type;
  const demo = kind === 'demo';
  dialog.innerHTML = `
    <div class="enquiry-in" data-lenis-prevent>
      <h2 id="enquiry-title" tabindex="-1">${demo ? 'Request a Demo' : 'Become a Partner'}</h2>
      <p class="enquiry-lead">Answer a few questions and the note writes itself. Then send it from your own email to ${inbox()}.</p>
      <form class="enquiry-form">
        <fieldset class="chips"><legend>Who are you?</legend>${Object.entries(AUDIENCES).map(([id, [l]], i) => option('radio', 'who', id, l, audience ? id === audience : !i)).join('')}</fieldset>
        ${demo
          ? `<fieldset class="chips"><legend>What would you like to see?</legend>${Object.entries(DEMOS).map(([id, l], i) => option('radio', 'demo', id, l, !i)).join('')}</fieldset>`
          : `<fieldset class="chips"><legend>What interests you?</legend>${OPPORTUNITIES.map((o) => option('checkbox', 'interest', o.id, o.title, interests.includes(o.id))).join('')}</fieldset>`}
        <label class="field"><span>City or venue <small>(optional)</small></span><input name="place" type="text" maxlength="80" autocomplete="off"></label>
        <fieldset class="chips"><legend>When?</legend>${Object.entries(TIMES).map(([id, l], i) => option('radio', 'when', id, l, !i)).join('')}</fieldset>
        <label class="field"><span>Your note</span><textarea id="enquiry-note" rows="9"></textarea></label>
      </form>
      <div class="row"><a class="btn gold big" data-gmail target="_blank" rel="noopener">${icon('mail')}Send with Gmail</a><a class="btn line big" data-mail target="_blank" rel="noopener">Use another email app</a><button class="btn line big" data-copy>${icon('copy')}Copy the note</button></div>
      <button class="icon-btn close" data-close aria-label="Close">${icon('close')}</button>
    </div>`;
  compose();
  openDialog(dialog);
  $('#enquiry-title').focus({ preventScroll: true });
}

async function copy() {
  const note = $('#enquiry-note');
  try {
    await navigator.clipboard.writeText(note.value);
    toast('Note copied');
  } catch {
    note.focus();
    note.select();
    toast('Press Ctrl+C or Cmd+C to copy the note');
  }
}

export function setupEnquiry() {
  setupDialog(dialog);
  dialog.addEventListener('submit', (e) => e.preventDefault());
  dialog.addEventListener('input', (e) => {
    if (e.target.id !== 'enquiry-note') compose();
    else address();
  });
  dialog.addEventListener('click', (e) => { if (e.target.closest('[data-copy]')) copy(); });
  $$('[data-enquiry]').forEach((b) => b.addEventListener('click', () => openEnquiry(b.dataset.enquiry)));
}
