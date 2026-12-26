# Scent-Station

**An interactive 3D website for a smart fragrance vending machine.** You walk up, pick one of twelve scents, pay by UPI and spray it on with a handheld hose. The machine is a concept, and this website shows how it would look and work.

### [See it live: scent-station-ashy.vercel.app](https://scent-station-ashy.vercel.app)

![The home page: a black and gold vending machine in 3D with twelve lit perfume bottles](docs/images/hero.jpg)

Built with plain JavaScript, Three.js and GSAP. There is no framework, no backend and no downloaded 3D model: the machine, the bottles and the ingredients around them are made in code.

## What you can do on the site

- **Turn the machine.** Drag it, pick a scent, and watch the hose lift out and spray.
- **Scroll through a purchase** in four steps, then see the machine come apart to show its parts.
- **Watch one perfume bottle turn through all twelve scents** as you scroll. The liquid, light and floating ingredients change with each one.
- **Browse the store** with search, filters, a bag and a wishlist that are still there when you come back.
- **Find a sample station** by city or type of place.
- **Watch the 32 second film** about the idea.

| | |
|---|---|
| ![The machine pulled apart, with its touchscreen, payment panel, cartridges and spray hose labelled](docs/images/exploded-view.jpg) | ![A lavender perfume bottle in 3D with sprigs of lavender floating around it](docs/images/discover.jpg) |
| ![The hose lifted out of the machine and spraying](docs/images/spray.jpg) | ![Concept pictures of the machine in a mall, a campus, a gym and an airport](docs/images/places.jpg) |

## The hardest part: keeping it smooth

An earlier version looked good but kept pausing while scrolling on a laptop without a dedicated graphics card. So every frame of a first visit was timed on that laptop (Intel UHD graphics, plugged in), scrolling from the top of the page to the bottom:

| | Before | After |
|---|---|---|
| Pauses longer than 0.1 seconds | 10 per visit | 1 or 2 per visit |
| Longest pause | 0.60 to 0.80 seconds | 0.17 seconds |

*Before: 2 visits. After: 5 visits.*

What made the difference:

- **One shader at a time.** About 40 shaders used to be compiled together in the middle of a scroll. Now they are prepared one by one in the background, long before they are needed.
- **One shared material for every floating ingredient**, so moving from one scent to the next compiles nothing new.
- **Textures painted on the processor.** Painting labels and screens on the graphics chip was the likely cause of the longest pause.
- **A warm-up behind the opening screen.** The browser draws small samples of the page there, so it has already done the slow first-time work when you start scrolling.
- **Detail that fits the device.** The site checks the graphics chip, limits how many pixels it draws, and lowers the detail quickly if frames arrive late.

If a browser can't show 3D, it gets still pictures instead. If someone has asked their device for less motion, the animations stay off.

## Built with

| | |
|---|---|
| 3D | [Three.js](https://threejs.org) |
| Animation and scrolling | [GSAP](https://gsap.com) with ScrollTrigger, [Lenis](https://lenis.darkroom.engineering) |
| Page | HTML, CSS and JavaScript modules, [Lucide](https://lucide.dev) icons |
| Build and hosting | [Vite](https://vite.dev), [Vercel](https://vercel.com) |
| Pictures and film | [Blender](https://www.blender.org), [Remotion](https://www.remotion.dev) |

Libraries and fonts are part of the site, so it loads nothing from other servers.

## Run it yourself

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
git clone https://github.com/arnav-gitcoder/Scent-Station.git
cd Scent-Station
npm install
npm run dev
```

Then open <http://localhost:5173>. No account, API key or database is needed.

## If you want to learn from the code

| To see how | Read |
|---|---|
| A 3D machine is built from simple shapes | [`src/three/vending-machine.js`](src/three/vending-machine.js) |
| The spray hose bends and moves | [`src/three/hose.js`](src/three/hose.js) |
| The glass bottle and its liquid are made | [`src/three/bottle.js`](src/three/bottle.js) |
| Scrolling drives a 3D scene | [`src/animations/showcase-timeline.js`](src/animations/showcase-timeline.js) |
| Detail adapts to slow and fast devices | [`src/three/quality.js`](src/three/quality.js) |
| Parts of a page load only when needed | [`src/components/lazy-sections.js`](src/components/lazy-sections.js) |

To change text, products, colours or pictures, see the [editing guide](docs/GUIDE.md).

## What is real and what is a sample

This is a concept, and no machine has been installed yet.

- Products, prices, ratings and stations are samples, and the site says so.
- The machine's technology is planned, not built.
- The pictures of machines in real-looking places are 3D renders.
- The checkout stops before payment. The contact forms open the visitor's own email app, and the site has no server that could store anything.

## About this project

The idea comes from the Innovation and Entrepreneurship course at Thapar Institute of Engineering and Technology, Patiala.

I built the website with Claude, an AI assistant. I set the brief and the technology, reviewed each version and decided what to change. Claude wrote most of the code and made the 3D pictures and the film to that brief.

**Next:** test it on real phones, add automated tests, and connect a real backend for stock and payments if the machine goes ahead.

## Contact

**Arnav Srivastava**: [Portfolio](https://discover-arnav-srivastava.vercel.app) | [LinkedIn](https://www.linkedin.com/in/arnav-srivastava-tech) | [GitHub](https://github.com/arnav-gitcoder) | [Email](mailto:srivastavaarnav2004@gmail.com)

## Credits

Fonts: Sora and Manrope, under the SIL Open Font License. Film music: "G Eazy NBA type" by Arulo, from Mixkit. Film sound effects: public domain recordings from Freesound.
