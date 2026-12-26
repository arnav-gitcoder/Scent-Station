export function setupNavbar() {
  const nav = document.getElementById('nav'), burger = document.getElementById('burger'), menu = document.getElementById('menu');
  const toggle = (open) => {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  burger.addEventListener('click', () => toggle(!nav.classList.contains('open')));
  menu.addEventListener('click', (e) => e.target.closest('a') && toggle(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { toggle(false); burger.focus(); } });
  addEventListener('pointerdown', (e) => { if (!nav.contains(e.target)) toggle(false); });

  // Mark the section being read
  const links = [...menu.querySelectorAll('a:not(.btn)')];
  const sections = [...document.querySelectorAll('main section')];
  const owner = { problem: 'home', features: 'technology', discover: 'store', vision: 'about', business: 'about' }; // sections that belong to a menu entry
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) {
      const id = '#' + (owner[e.target.id] ?? e.target.id);
      links.forEach((a) => (a.getAttribute('href') === id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => seen.observe(s));
}
