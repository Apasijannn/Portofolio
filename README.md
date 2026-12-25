# Ghazanfar Latief, Game Programmer

My portfolio: **https://apasijannn.github.io/Portofolio/**

| Page | What it is |
|---|---|
| [`scroll.html`](https://apasijannn.github.io/Portofolio/scroll.html) | The main page, ink on paper, with Kuro the robot cat ninja in 3D and two koi that swim behind the text |
| [`rooms.html`](https://apasijannn.github.io/Portofolio/rooms.html) | Zhan's Room: my own room in 3D, with the portfolio on the laptop screen |

## Built with

Vite, TypeScript, Three.js, Blender and Web Audio. No UI framework.

## Run it

Node.js 22.12 or newer.

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run build      # type-check, then the static site in dist/
npm run preview    # serve dist/ at http://127.0.0.1:4180
```

## Where things are

| Path | What is in it |
|---|---|
| `src/data/` | All texts: profile, projects, skills, save log. Both pages read from here |
| `src/scroll/` | The main page: layout, Kuro, koi, brush cursor, project details |
| `src/rooms/` | The room: camera, lighting, the laptop screen, glitch lines |
| `public/assets/` | Images, gameplay loops, 3D models and the CV |
| `scripts/` | Browser checks. With the dev server running: `node scripts/qa-scroll.mjs`, `node scripts/qa-rooms.mjs` |

Both pages respect reduced motion. The main page also works without WebGL.

Every push to `main` builds the site and puts it on GitHub Pages. Sources and licences are in [docs/ASSETS.md](docs/ASSETS.md).
