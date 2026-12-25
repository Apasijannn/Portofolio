// Save log: education, competitions, milestones. Newest first.
// Only evidenced entries. Fill `result` when you know the placement.

export interface LogEntry {
  date: string;
  kind: 'education' | 'competition' | 'jam' | 'milestone';
  title: string;
  where: string;
  detail: string;
  result?: string;
  projectId?: string;
}

export const saveLog: LogEntry[] = [
  {
    date: 'Jan 2027',
    kind: 'milestone',
    title: 'Looking for a game programming internship',
    where: 'Remote or on-site',
    detail: 'Gameplay, AI or tools programming — Unity/C#, Godot or Roblox teams.',
  },
  {
    date: 'Dec 2026',
    kind: 'jam',
    title: 'Gamevidia — Arkavidia 11.0',
    where: 'Institut Teknologi Bandung · 10-day jam',
    detail: 'Built Bits & Bonds with a team of four under a no-generative-AI asset rule.',
    projectId: 'bits-and-bonds',
  },
  {
    date: 'Sep – Oct 2026',
    kind: 'competition',
    title: 'MAGE 12 — Game Development',
    where: 'ITS Surabaya',
    detail: 'WATERWAYS went through progress reviews, playtesting and a final-round pitch.',
    result: '2nd place',
    projectId: 'waterways',
  },
  {
    date: '2026',
    kind: 'competition',
    title: 'JAWARA 2026 (GDB) — Coding category',
    where: 'Game Developer Bandung',
    detail: 'Solo entry: BARUDAKS, a data-driven dialogue game.',
    projectId: 'barudaks',
  },
  {
    date: '2026',
    kind: 'competition',
    title: 'BRIN AIDeaNation 2026',
    where: 'BRIN · team of three',
    detail: 'Stetho-Seq: an AI screening concept for congenital heart murmurs at community health centres. Certificate of participation.',
  },
  {
    date: '2024 – now',
    kind: 'education',
    title: 'B.Sc. Artificial Intelligence Engineering',
    where: 'Institut Teknologi Sepuluh Nopember (ITS)',
    detail: 'Currently in the 5th semester. Coursework in AI/ML, algorithms and software engineering.',
  },
];
