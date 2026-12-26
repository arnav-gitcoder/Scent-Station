import { byId, FORMATS, image } from '../data/fragrances.js';
import { rupees } from '../utils/helpers.js';
import { icon } from './icons.js';
import { openDialog, setupDialog, toast } from './dialog.js';
import { shop, price, MAX } from '../utils/storage.js';
import { openProduct } from './product-modal.js';

const dialog = document.getElementById('bag');
let view = 'bag'; // bag, saved or checkout

const line = (l) => {
  const s = byId[l.id];
  return `<li data-id="${l.id}" data-size="${l.size}">
    <button class="thumb" data-view aria-label="View ${s.name}"><img src="${image(s)}" alt="" width="80" height="100"></button>
    <div><h3>${s.name}</h3><p>${FORMATS[s.format]}, ${s.sizes[l.size][0]}</p>
      <div class="stepper small" role="group" aria-label="Quantity of ${s.name}"><button data-less aria-label="One fewer">${icon('minus')}</button><output>${l.qty}</output><button data-more aria-label="One more" ${l.qty >= MAX ? 'disabled' : ''}>${icon('plus')}</button></div></div>
    <p class="line-price">${rupees(price(l) * l.qty)}</p>
    <button class="icon-btn" data-remove aria-label="Remove ${s.name}">${icon('trash')}</button>
  </li>`;
};
const savedLine = (id) => {
  const s = byId[id];
  return `<li data-id="${id}" data-size="0">
    <button class="thumb" data-view aria-label="View ${s.name}"><img src="${image(s)}" alt="" width="80" height="100"></button>
    <div><h3>${s.name}</h3><p>${FORMATS[s.format]}, from ${rupees(s.sizes[0][1])}</p><button class="btn small line" data-move>Add to bag</button></div>
    <button class="icon-btn" data-unsave aria-label="Remove ${s.name} from wishlist">${icon('trash')}</button>
  </li>`;
};

function body() {
  if (view === 'checkout') return `
    <div class="demo">
      <h3>This is where you would pay.</h3>
      <p>Scent-Station is a prototype, so checkout stops here. No details were collected and nothing has been charged.</p>
      <dl>${shop.lines.map((l) => `<div><dt>${byId[l.id].name}, ${byId[l.id].sizes[l.size][0]}, ${l.qty} ${l.qty > 1 ? 'bottles' : 'bottle'}</dt><dd>${rupees(price(l) * l.qty)}</dd></div>`).join('')}<div class="sum"><dt>Subtotal</dt><dd>${rupees(shop.subtotal)}</dd></div></dl>
      <button class="btn line big" data-tab="bag">${icon('back')}Back to bag</button>
    </div>`;
  if (view === 'saved') return shop.saved.length
    ? `<ul class="lines">${shop.saved.map(savedLine).join('')}</ul>`
    : `<div class="empty"><p>No saved scents yet. Tap the heart on any fragrance to keep it here.</p><button class="btn line" data-shop>Explore scents</button></div>`;
  return shop.lines.length
    ? `<ul class="lines">${shop.lines.map(line).join('')}</ul>`
    : `<div class="empty"><p>Your bag is empty. Find a scent you love and add it here.</p><button class="btn line" data-shop>Explore scents</button></div>`;
}

function render() {
  const keep = dialog.querySelector('.drawer-scroll')?.scrollTop ?? 0;
  dialog.innerHTML = `
    <div class="drawer-in">
      <header role="none"><h2 id="bag-title" class="sr">Bag and wishlist</h2>
        <div class="tabs"><button data-tab="bag" aria-pressed="${view !== 'saved'}">Bag <b>${shop.count}</b></button><button data-tab="saved" aria-pressed="${view === 'saved'}">Wishlist <b>${shop.saved.length}</b></button></div>
        <button class="icon-btn" data-close aria-label="Close">${icon('close')}</button></header>
      <div class="drawer-scroll" data-lenis-prevent>${body()}</div>
      ${view === 'bag' && shop.lines.length ? `<footer role="none"><p><span>Subtotal</span><b>${rupees(shop.subtotal)}</b></p><button class="btn gold big" data-checkout>Go to demo checkout</button><p class="note">Demonstration only. No payment is taken.</p></footer>` : ''}
    </div>`;
  dialog.querySelector('.drawer-scroll').scrollTop = keep;
}

export function setupCart() {
  setupDialog(dialog);
  const badge = document.getElementById('bag-count'), opener = document.getElementById('open-bag');
  opener.addEventListener('click', () => { view = 'bag'; render(); openDialog(dialog); });
  shop.onChange(() => {
    const n = shop.count;
    badge.hidden = !n;
    badge.textContent = n;
    opener.setAttribute('aria-label', n ? `Shopping bag, ${n} ${n === 1 ? 'item' : 'items'}` : 'Shopping bag, empty');
    if (dialog.open) { if (view === 'checkout' && !n) view = 'bag'; render(); }
  });
  dialog.addEventListener('click', (e) => {
    const on = (sel) => e.target.closest(sel), li = on('li'), id = li?.dataset.id, size = +li?.dataset.size;
    const refocus = (sel) => dialog.querySelector(`li[data-id="${id}"][data-size="${size}"] ${sel}`)?.focus();
    const qty = shop.lines.find((l) => l.id === id && l.size === size)?.qty;
    if (on('[data-tab]')) { view = on('[data-tab]').dataset.tab; render(); dialog.querySelector(`.tabs [data-tab="${view}"]`).focus(); }
    else if (on('[data-checkout]')) { view = 'checkout'; render(); dialog.querySelector('.demo button').focus(); }
    else if (on('[data-shop]')) { dialog.close(); document.getElementById('store').scrollIntoView(); }
    else if (on('[data-less]')) { shop.setQty(id, size, qty - 1); refocus('[data-less]'); }
    else if (on('[data-more]')) { shop.setQty(id, size, qty + 1); refocus('[data-more]'); }
    else if (on('[data-remove]')) { shop.setQty(id, size, 0); toast(`${byId[id].name} removed from bag`); }
    else if (on('[data-unsave]')) shop.toggleSaved(id);
    else if (on('[data-move]')) { shop.add(id); toast(`${byId[id].name} added to bag`); }
    else if (on('[data-view]')) { dialog.close(); openProduct(id); }
  });
}
