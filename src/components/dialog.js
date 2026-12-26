/** Opens and closes the native dialogs, and tells the scroll engine to hold still while one is up. */
export function openDialog(d) {
  if (!d.open) d.showModal();
  document.documentElement.classList.add('locked');
  dispatchEvent(new CustomEvent('scroll-lock', { detail: true }));
}
export function setupDialog(d) {
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  d.addEventListener('close', () => {
    if (document.querySelector('dialog[open]')) return;
    document.documentElement.classList.remove('locked');
    dispatchEvent(new CustomEvent('scroll-lock', { detail: false }));
  });
}
let timer;
export function toast(text) {
  const t = document.getElementById('toast');
  t.textContent = text;
  t.classList.add('on');
  clearTimeout(timer);
  timer = setTimeout(() => t.classList.remove('on'), 2600);
}
