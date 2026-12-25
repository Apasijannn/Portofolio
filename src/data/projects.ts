// Project library. Order = display order. Facts below come from the project
// docs/itch pages; anything not confirmed is left empty and simply not shown.
// `contributions` = MY individual work (leave [] until written — the UI hides it).
// `highlights`   = what the build does technically (team-level facts).

export interface Project {
  id: string;
  title: string;
  tagline: string;
  description: string;
  genre: string;
  platforms: string[];
  engine: string;
  tech: string[];
  event?: string;
  date?: string;
  duration?: string;
  team?: { size: number; name?: string; note?: string }; // omit until confirmed
  role?: string;
  contributions: string[];
  highlights: string[];
  award?: string; // stamped on its cover
  challenge?: { problem: string; approach: string };
  cover: string;
  clip?: string; // gameplay loop without extension: .mp4, and .webp for its first frame (the main menu)
  coverAlt: string;
  spine: string; // colour used for the 3D game-case spine on the shelf
  links: { label: string; href: string }[];
  featured: boolean;
}

export const projects: Project[] = [
  {
    id: 'waterways',
    title: 'WATERWAYS',
    tagline: 'Every drop is a decision.',
    description:
      'An isometric pixel-art puzzle-strategy game: dig canals and reshape terrain to keep a growing city watered through 45 days of droughts and floods.',
    genre: 'Puzzle · Strategy · Simulation',
    platforms: ['Windows', 'Web'],
    engine: 'Godot',
    tech: ['GDScript', 'Godot 4.6', 'Tile-based water simulation'],
    event: 'MAGE 12 Game Development competition, ITS — final-round pitch',
    award: '2nd place, MAGE 12',
    date: 'Sep – Oct 2026',
    duration: '~3.5 weeks',
    team: { size: 3, name: 'Ayam Renang' },
    role: 'Gameplay programmer',
    contributions: ['Water simulation, weather events and the terrain tools.'],
    highlights: [
      'Every tile stores a water depth. The flow runs at a fixed 20 steps per second, so canals behave the same at any frame rate.',
      'Floods are not scripted. A river that gets too full spills over its banks by itself.',
      'Playtested with 7 players via a post-play survey before the final pitch.',
    ],
    challenge: {
      problem: 'Water has to look continuous and stay stable while the player is rewriting the terrain under it.',
      approach: 'Run the flow on a fixed-step grid, decoupled from rendering, so results stay deterministic no matter the frame rate.',
    },
    cover: 'assets/images/waterways.webp',
    clip: 'assets/video/waterways',
    coverAlt: 'WATERWAYS key art: a pixel-art city beside winding canals',
    spine: '#3f8fd1',
    links: [
      { label: 'Play on itch.io', href: 'https://zhan01.itch.io/waterways' },
      { label: 'Pitch site', href: 'https://apasijannn.github.io/waterways-pitch/' },
    ],
    featured: true,
  },
  {
    id: 'bits-and-bonds',
    title: 'Bits & Bonds',
    tagline: 'A reverse Little Alchemy.',
    description:
      'A cozy experiment game: take everyday objects apart with a knife, blender, blowtorch or battery to discover 18 elements across a series of shipments.',
    genre: 'Cozy · Puzzle · Experiment',
    platforms: ['Web (WebGL)', 'Windows'],
    engine: 'Unity',
    tech: ['C#', 'Unity 6 URP', 'Blender Python', 'Custom shaders', 'Python/NumPy audio'],
    event: 'Gamevidia game jam — Arkavidia 11.0 (theme: “Back to Basics”)',
    date: 'Dec 2026',
    duration: '10 days',
    team: { size: 4, note: 'Zhan01, JustDitz, Hexione & Penelo-page' },
    role: 'Gameplay programmer',
    contributions: ['Game flow, element recipes, the tutorial and automated playtests.'],
    highlights: [
      'Automated tests play through all three shipments, so a changed recipe can never leave one unsolvable.',
      'Music and sound effects are synthesized in Python. No samples, no generative AI assets.',
      'Custom URP shaders and VFX for each tool interaction.',
    ],
    cover: 'assets/images/bits-and-bonds.webp',
    clip: 'assets/video/bits-and-bonds',
    coverAlt: 'Bits & Bonds cover: a cozy workbench with tools and glowing elements',
    spine: '#e0a03a',
    links: [{ label: 'Play on itch.io', href: 'https://zhan01.itch.io/bits-bonds' }],
    featured: true,
  },
  {
    id: 'barudaks',
    title: 'BARUDAKS',
    tagline: 'You are the fourth voice at the table.',
    description:
      'An interactive dialogue game set in a Bandung warkop. You join Oji, Najmi and Copwan as the fourth friend — branching choices, relationship values and free-text replies.',
    genre: 'Narrative · Dialogue',
    platforms: ['Web'],
    engine: 'Godot',
    tech: ['GDScript', 'Godot 4.6', 'JSON-driven dialogue'],
    event: 'JAWARA 2026 (GDB) — Coding category',
    date: '2026',
    team: { size: 1, note: 'Solo — art credited to third-party packs' },
    role: 'Programming, game design & narrative',
    contributions: [
      'Built the dialogue runtime: branching nodes, relationship values and free-text replies, all loaded from JSON.',
      'Wrote the game design and the script for all three characters.',
    ],
    highlights: [
      'Dialogue content is data, not code — new scenes are authored as JSON without touching scripts.',
    ],
    cover: 'assets/images/barudaks.webp',
    coverAlt: 'BARUDAKS title art: friends around a warkop table at night',
    spine: '#d0573b',
    links: [],
    featured: true,
  },
  {
    id: 'tactical-outpost',
    title: 'Tactical Outpost: Blackout',
    tagline: 'Hold the generator. Survive the waves.',
    description:
      'An endless wave shooter: hold a generator against zombies with an AI squadmate at your side, while the game adapts to how well you play.',
    genre: 'FPS · Wave survival',
    platforms: ['Windows'],
    engine: 'Unity',
    tech: ['C#', 'Unity'],
    date: 'Oct – Dec 2026',
    team: { size: 3 },
    role: 'Gameplay & AI programmer',
    contributions: ['Adaptive difficulty, its machine learning model and survival mode.'],
    highlights: [
      'After every wave the game scores accuracy, survival, generator health and kill rate, then moves the difficulty one small step.',
      'A random forest built on 6,000 simulated players helps rate your skill. It runs in plain C# inside Unity.',
    ],
    cover: 'assets/images/tactical-outpost.webp',
    clip: 'assets/video/tactical-outpost',
    coverAlt: 'Main menu of Tactical Outpost: Blackout, a masked soldier in front of a red-lit power station',
    spine: '#6b7a4a',
    links: [{ label: 'Source on GitHub', href: 'https://github.com/Apasijannn/Mini-Project-TacticalOutpost-Game' }],
    featured: false,
  },
  {
    id: 'eggheist',
    title: 'EggHeist',
    tagline: 'Steal, hatch, defend your base.',
    description:
      'A Roblox steal-and-collect simulator: raid biomes for eggs, hatch pets and grow a base economy. In development.',
    genre: 'Simulator · Multiplayer',
    platforms: ['Roblox'],
    engine: 'Roblox Studio',
    tech: ['Luau', 'Rojo', 'Server/client service architecture'],
    // team: TODO — add { size } once confirmed
    role: '',
    contributions: [],
    highlights: [
      'Server-authoritative services (data, economy) split from client and shared modules, synced into Studio with Rojo.',
      'A Python place-builder script generates the map layout.',
    ],
    cover: '',
    coverAlt: '',
    spine: '#9a6bd1',
    links: [],
    featured: false,
  },
];

/** The games shown in Zhan's Room and on the scrolling page, in this order. */
export const showcase = ['waterways', 'bits-and-bonds', 'tactical-outpost'].map((id) => projects.find((p) => p.id === id)!);
