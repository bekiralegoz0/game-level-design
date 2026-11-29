// Sunum raporunun ortak tipleri: model ve otomasyon bölümü ikisi de buradan okur (döngüsel import olmasın).

export interface RepoFacts {
  commits: number;
  tests: number;
  srcLines: number;
  firstCommit: string;
  lastCommit: string;
  days: number;
}

export const MECHANICS = ['Ice Door', 'Shutter', 'Ghost', 'Sayaçlı Ghost', 'Flip Door'] as const;
export type Mechanic = (typeof MECHANICS)[number];
