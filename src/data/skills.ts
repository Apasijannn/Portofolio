// Skills are listed with the projects that prove them — no self-rated percentages.
// `proof` holds project ids (see projects.ts) or a short free-text source.

export interface Skill {
  name: string;
  proof: string[];
}
export interface SkillGroup {
  id: string;
  title: string;
  note: string;
  items: Skill[];
}

export const skillGroups: SkillGroup[] = [
  {
    id: 'engines',
    title: 'Engines & 3D',
    note: 'Jam builds in Godot and Unity; this site in Three.js.',
    items: [
      { name: 'Godot', proof: ['waterways', 'barudaks'] },
      { name: 'Unity', proof: ['bits-and-bonds', 'tactical-outpost'] },
      { name: 'Three.js (WebGL)', proof: ['This website'] },
      { name: 'Blender', proof: ['bits-and-bonds'] },
    ],
  },
  {
    id: 'languages',
    title: 'Languages',
    note: 'What the code is actually written in.',
    items: [
      { name: 'C#', proof: ['bits-and-bonds', 'tactical-outpost'] },
      { name: 'GDScript', proof: ['waterways', 'barudaks'] },
      { name: 'Python', proof: ['bits-and-bonds', 'eggheist', 'AI / ML coursework'] },
      { name: 'TypeScript / JavaScript', proof: ['This website'] },
    ],
  },
  {
    id: 'systems',
    title: 'Gameplay & AI systems',
    note: 'The parts I like building most.',
    items: [
      { name: 'Fixed-timestep simulation', proof: ['waterways'] },
      { name: 'Adaptive difficulty (DDA)', proof: ['tactical-outpost'] },
      { name: 'Utility AI & state machines', proof: ['tactical-outpost', 'world:Kuro'] },
      { name: 'Data-driven dialogue systems', proof: ['barudaks'] },
      { name: 'Steering behaviors & flocking', proof: ['world:birds'] },
      { name: 'Client-server architecture', proof: ['eggheist'] },
    ],
  },
];
