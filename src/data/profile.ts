// Personal info lives here and only here. Edit this file to update the site.
// Anything marked TODO is not confirmed yet.

export interface Link {
  label: string;
  href: string;
  handle?: string;
}

export const profile = {
  name: 'Ghazanfar Latief',
  fullName: 'Muhammad Dayyan Ghazanfar Latief',
  shortName: 'Zhan',
  role: 'Game Programmer',
  studio: 'Zhan Studio',
  tagline: 'I build the systems under the game — water that flows, guards that notice, choices that remember.',
  availability: 'Open to game programming internships · from Jan 2027',
  location: 'Surabaya, Indonesia · remote-friendly',
  education: {
    school: 'Institut Teknologi Sepuluh Nopember (ITS)',
    program: 'B.Sc. Artificial Intelligence Engineering (Rekayasa Kecerdasan Artifisial)',
    status: '5th semester',
  },
  // Short paragraphs, first person. Keep each under ~45 words.
  about: [
    'I’m Zhan, an AI Engineering student at ITS who keeps ending up in game engines. I like the part of games players never see: the simulation tick, the state machine, the data that decides what happens next.',
    'Most of what I’ve built came out of game jams and competitions — Godot and Unity, solo and in small teams, usually with a hard deadline and a playable build at the end. A Roblox game is in progress.',
    'Next I want to learn how a real studio ships: code review, profiling on target hardware, and systems that other people have to live with for years.',
  ],
  // How I work — short, verifiable habits rather than adjectives.
  principles: [
    { title: 'Simulate first, then decorate', body: 'Get the rule running at a fixed tick, prove it with a debug view, then add the juice.' },
    { title: 'Data over hardcode', body: 'Dialogue, levels and balancing live in JSON or resources so designers can tune without me.' },
    { title: 'Ship the build', body: 'A jam teaches scope: a small finished loop beats a big unfinished one.' },
  ],
  learning: ['Unity DOTS & profiling', 'Multiplayer netcode', 'Shader programming', 'Tools for designers'],
  quote: { text: 'Bravery is the key to success.', by: 'my dad' },
  email: 'ghazanfarlatief6@gmail.com', // public, the owner's choice
  // exported from docs/CV_Ghazanfar_Latief.docx; to update, export again under the same name
  cvUrl: 'assets/cv/cv.pdf',
  links: [
    { label: 'itch.io', href: 'https://zhan01.itch.io/', handle: 'zhan01' },
    { label: 'GitHub', href: 'https://github.com/Apasijannn', handle: 'Apasijannn' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/ghazanfar-latief-286a89340/', handle: 'ghazanfar-latief' },
  ] as Link[],
};
