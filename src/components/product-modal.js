import { SCENTS, byId, FORMATS, image } from '../data/fragrances.js';
import { rupees } from '../utils/helpers.js';
import { icon } from './icons.js';
import { openDialog, setupDialog, toast } from './dialog.js';
import { shop, MAX } from '../utils/storage.js';

const dialog = document.getElementById('product');
let current, size, qty;

const related = (s) => SCENTS.filter((x) => x !== s)
  .map((x) => [x, x.families.filter((f) => s.families.includes(f)).length + (x.format === s.format ? 0.5 : 0)])
  .sort((a, b) => b[1] - a[1]).slice(0, 3).map(([x]) => x);

function paint() {
  const s = current, saved = shop.isSaved(s.id);
  dialog.querySelector('[data-total]').textContent = rupees(s.sizes[size][1] * qty);
  dialog.querySelector('[data-qty]').textContent = qty;
  dialog.querySelector('[data-less]').disabled = qty <= 1;
  dialog.querySelector('[data-more]').disabled = qty >= MAX;
  const w = dialog.querySelector('[data-wish]');
  w.setAttribute('aria-pressed', saved);
  w.setAttribute('aria-label', saved ? 'Remove from wishlist' : 'Add to wishlist');
}

export function openProduct(id) {
  const s = (current = byId[id]);
  size = Math.min(1, s.sizes.length - 1);
  qty = 1;
  dialog.style.setProperty('--tone', s.color);
  dialog.innerHTML = `
    <div class="sheet-in" data-lenis-prevent>
      <div class="sheet-pic"><img src="${image(s)}" alt="${s.name} bottle" width="800" height="1000"></div>
      <div class="sheet-body">
        <p class="sheet-kind">${FORMATS[s.format]}, ${s.families.join(' and ').toLowerCase()}</p>
        <h2 id="product-name" tabindex="-1">${s.name}</h2>
        <p class="sheet-line">${s.line}</p>
        <p>${s.text}</p>
        <dl class="notes">
          ${[['Top', 'top'], ['Middle', 'middle'], ['Base', 'base']].map(([l, k]) => `<div><dt>${l}</dt><dd>${s.notes[k].join(', ')}</dd></div>`).join('')}
        </dl>
        <fieldset class="sizes"><legend>Size</legend>
          ${s.sizes.map(([l, p], i) => `<label><input type="radio" name="size" value="${i}" ${i === size ? 'checked' : ''}><span>${l}<small>${rupees(p)}</small></span></label>`).join('')}
        </fieldset>
        <div class="buy">
          <div class="stepper" role="group" aria-label="Quantity"><button data-less aria-label="One fewer">${icon('minus')}</button><output data-qty aria-live="polite">1</output><button data-more aria-label="One more">${icon('plus')}</button></div>
          <button class="btn gold big" data-add>Add to bag <span data-total></span></button>
          <button class="icon-btn wish" data-wish aria-pressed="false">${icon('heart')}</button>
        </div>
        <p class="note">Demo product. The price is a sample.</p>
        <h3>Good for</h3>
        <p class="tags">${s.occasions.map((o) => `<span>${o}</span>`).join('')}</p>
        <h3>You might also like</h3>
        <div class="related">${related(s).map((r) => `<button data-go="${r.id}"><img src="${image(r)}" alt="" width="160" height="200" loading="lazy"><span>${r.name}<small>${r.line}</small></span></button>`).join('')}</div>
      </div>
      <button class="icon-btn close" data-close aria-label="Close">${icon('close')}</button>
    </div>`;
  paint();
  openDialog(dialog);
  dialog.querySelector('.sheet-in').scrollTop = 0;
  dialog.querySelector('#product-name').focus({ preventScroll: true });
}

export function setupProduct() {
  setupDialog(dialog);
  dialog.addEventListener('change', (e) => { if (e.target.name === 'size') { size = +e.target.value; paint(); } });
  dialog.addEventListener('click', (e) => {
    const on = (sel) => e.target.closest(sel);
    if (on('[data-less]')) qty = Math.max(1, qty - 1);
    else if (on('[data-more]')) qty = Math.min(MAX, qty + 1);
    else if (on('[data-wish]')) shop.toggleSaved(current.id);
    else if (on('[data-go]')) return openProduct(on('[data-go]').dataset.go);
    else if (on('[data-add]')) {
      shop.add(current.id, size, qty);
      dialog.close();
      return toast(`${current.name}, ${current.sizes[size][0]}, added to bag`);
    } else return;
    paint();
  });
}
