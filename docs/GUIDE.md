# Editing guide

How to run, change and publish the Scent-Station website. For what the project is, see the [README](../README.md). All paths here start at the project folder.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
npm install
npm run dev            # work on it, at http://localhost:5173
npm run build          # production files in dist/, with every library and font included
npm run preview        # look at the built site
```

Opening `dist/index.html` by double-clicking will not work, because browsers block module scripts from files. Use `npm run preview` or any web host.

## Put it online

`vercel.json` holds the build settings, security headers and caching rules for [Vercel](https://vercel.com). From this folder:

```bash
npx vercel@latest --prod
```

On another host, upload `dist/` after `npm run build`. Set `SITE_URL=https://your-address` for that build so the share image and canonical link are right.

## How it is organised

```text
index.html                 all page copy, contact details, and what search engines and shared links show
public/
  images/                  still of the machine, share.jpg (shown when the link is shared), products/<id>.webp (800 x 1000), showcase/<id>.webp (used when 3D is unavailable),
                           scenes/ (the machine in four places, the bottle at home, all twelve in a line, the film's cover)
  video/                   the brand film in two sizes. The phone size is used on screens up to 900 pixels wide
  icons/                   favicon and app icons
  fonts/                   Sora and Manrope, under the SIL Open Font License
  404.html                 shown for a wrong address
  textures/, models/       empty on purpose: the machine and its textures are made in code
src/
  main.js                  start-up order, and what happens when 3D is not available
  components/              navbar, hero, store, product sheet, cart, station finder, business, footer...
  three/                   scene, quality, vending-machine, hose, materials, lighting, particles, interactions, screens,
                           and for the scroll showcase: showcase-scene, bottle, backdrop, ingredients
  animations/              scroll (Lenis and ScrollTrigger), transitions (reveals, magnets, section jumps)
  data/                    fragrances, showcase, stations, business
  styles/                  variables, global, one file per area, animations, responsive
  utils/                   storage (bag and wishlist), helpers
```

| To change | Edit |
| --- | --- |
| Products, prices, notes, colours | `src/data/fragrances.js` |
| Scroll showcase: mood, colours, floating ingredients, scroll length | `src/data/showcase.js` (names and notes come from `fragrances.js`) |
| Sample stations and cities | `src/data/stations.js` |
| Places gallery: pictures and text | `index.html`, under `id="spots"` |
| The film | replace the two files in `public/video/` and `public/images/scenes/film-poster.webp` |
| Partnership offers | `src/data/business.js` |
| Contact details | `index.html`: search for the email address. The forms and the privacy policy read it from the footer |
| Page text | `index.html` |
| How much detail the 3D draws on slow and fast devices | `src/three/quality.js` |
| Privacy policy and terms | `src/components/footer.js` |
| Colours, fonts, spacing | `src/styles/variables.css` |
| Spray hose: length, where it points, timing | `src/three/hose.js` |
| Camera angle in each scene | `WIDE` (desktop) and `TALL` (phone) in `src/three/scene.js` |

The first twelve products fill the machine's twelve slots, in order. `src/data/showcase-first.js` keeps the four profiles the showcase started with, in case you want one back.

Library versions are pinned in `package.json`. Nothing loads from another server: libraries and fonts are part of the site.

## Performance

- The page is usable before any 3D code arrives, and WebGL is checked before that code is downloaded.
- Features, stations and the business section load when they come near, or when the browser is idle.
- Shaders compile in the background behind the opening screen, so the page does not freeze when the 3D appears.
- `quality.js` picks a level from the graphics chip, limits the number of pixels drawn, and steps down within half a second if frames arrive late.
- Drawing stops when a scene is off screen or the tab is hidden, and runs at half rate while nothing is being scrolled or touched. Shadows are redrawn only when something moves.
- Browsers with no working graphics chip get still pictures. Add `?debug` to the address to force 3D there.
- The machine is about 120 draw calls: static parts are merged, and the parts all cartridges share are instanced.
- The film downloads only when someone presses play, and pauses when it is scrolled out of sight.
- With `prefers-reduced-motion`, there is no smooth scrolling, loading screen, curtain or looping animation.

## What is a demonstration

- Products, prices and ratings are samples.
- Stations are samples. No machine is installed. The pictures of machines in a mall, a campus, a gym and an airport are 3D renders, and the film is a concept film.
- Checkout stops before payment and asks for no details. The bag and wishlist are saved only in the visitor's browser.
- The partner and demo forms write a note that the visitor sends from their own email. The site itself sends and stores nothing.
- The QR codes on the machine are patterns, not payment links.
- The features under "Engineered for Everyday Luxury" are planned.

## Before selling anything

Have the privacy policy and terms reviewed. A real shop also needs a backend for payments, stock and orders. Swap the sample products and stations for real ones, then remove the demo notes.
