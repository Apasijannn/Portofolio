# Assets & Licences

## Made for this project

| Asset | Where | Notes |
|---|---|---|
| Logo "zhan" | `src/logo.ts`, `public/zhan.svg`, `rooms.html`, `scroll.html`, neon sign in the 3D room | The owner's own picture, redrawn as vectors. |
| Sound | `src/ui/audio.ts` | Synthesized. No audio files. |

Nothing was bought.

## Images: `public/assets/images/`

These are the owner's own work, copied from the owner's itch.io pages and local game folders and converted to WebP.

| File | Size | Origin |
|---|---|---|
| `waterways.webp` | 38 kB | Cover/key art of WATERWAYS, from the MAGE 12 project folder |
| `bits-and-bonds.webp` | 49 kB | Cover from the Bits & Bonds itch.io page (Arkavidia 11.0 Gamevidia jam) |
| `barudaks.webp` | 14 kB | BARUDAKS cover from the owner's itch.io covers |
| `tactical-outpost.webp` | 52 kB | Main menu of Tactical Outpost: Blackout, the owner's own screenshot |
| `wallpaper.webp` | 78 kB | **Third-party art** (Wallpaper Engine workshop 1039919954, "Zoro (Black and White)"). The rights stay with the artist |

## Fonts

All fonts are bundled through @fontsource and served from the site itself.

| Font | Package | Licence |
|---|---|---|
| Bricolage Grotesque (variable) | `@fontsource-variable/bricolage-grotesque` | SIL Open Font License 1.1 |
| IBM Plex Sans 400/500/600 | `@fontsource/ibm-plex-sans` | SIL Open Font License 1.1 |

## Code libraries

| Library | Licence |
|---|---|
| three | MIT |
| vite | MIT |
| typescript | Apache-2.0 |
| playwright-core (dev only, not shipped) | Apache-2.0 |

## Gameplay loops (`public/assets/video/`)

Silent 11 to 14 s cuts (1280x720, H.264) of the owner's own recordings; the `.webp` next to each is its first frame.

| File | Cut from |
|---|---|
| waterways.mp4 | `MAGE 12/TRAILER/FOOTAGE/01_menu_to_game.mp4`, `WATERWAYS_Cuplikan_15s_tanpa_teks.mp4` |
| bits-and-bonds.mp4 | `Bits & Bonds - Gameplay Trailer.mp4` |
| tactical-outpost.mp4 | main menu screenshot, `Demo_BLACKOUT_Kelompok_Dingo.mp4` (cropped to leave out the subtitles) |

## Kuro, the shinobi (`public/assets/kuro/`)

- `kuro-shinobi.bin`: the model with its 11 moves, a gzipped glTF binary that the page unpacks itself (2.4 MB instead of 5.7). Made by `node assets-source/kuro-shinobi/build.mjs`, which also writes the plain `Kuro-Shinobi.glb` next to the script (opens in Blender, Unity, Godot). Add `check` to list, per move, how deep any part sinks into another and how fast the paws turn. Shapes follow the owner's own ninja Kuro drawings.
- It starts from `assets-source/kuro-shinobi/Kuro-Flight.glb`, built by `assets-source/kuro-paws/build_paws.py` from the owner's `INTERN/Kuro-Hover-V2/Flight/Kuro-Flight.blend` (read only).
- `board.ts` and `board.config.mjs` bundle the same viewer for the design canvas.

## Ink pictures of `scroll.html` (`public/assets/ink/`)

- `top`, `bottom`, `dot-paper`, `koi-*`, `fire-*`: painted for this page.
- `waterways`, `bits-and-bonds`, `tactical-outpost`: the owner's covers, redrawn as ink; `*-frame`: their torn edges.
- `kuro-wave`, `kuro-play`: from the owner's ninja Kuro drawings. Shown only when WebGL is not available.
- Cursor (`src/scroll/cursor/assets/`): the owner's `INTERN/references/kuro/cursors/01-Orbit-Arrow.png`, painted again in ink for this page. `public/zhan-blue.svg`: the logo icon in blue.
- Fonts: Figtree and Protest Revolution, both SIL OFL 1.1, through `@fontsource`.

## Zhan's Room (`public/assets/models/zhan-room/`)

- `room.json`, `room.bin`, `albedo.webp`, `light.webp`: the owner's Blender room, refitted and baked by `assets-source/zhan-room` (the original file is only read).
- `cert.webp`: the owner's MAGE 12 certificate; names, numbers and signatures of other people are blurred.
- `wide.webp`, `pad.webp`: moon wallpapers drawn by script (`blue/tex*.py`).
