// Tarayıcıda saklanan ilerleme. Kişisel veri yok: yalnızca rastgele oyuncu kimliği.
import type { Obstacle } from './flow';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface ProgressData {
  playerId: string;
  experienced?: boolean;
  /** Sıralı level listesindeki konum (0 tabanlı). */
  currentIndex: number;
  attempts: Record<string, number>;
  failed: Record<string, number>;
  introsSeen: Obstacle[];
  finished?: boolean;
}

const KEY = 'gb.progress.v1';

export function randomId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export class ProgressStore {
  data: ProgressData;

  constructor(private readonly storage: StorageLike, makeId: () => string = randomId) {
    this.data = this.load() ?? { playerId: makeId(), currentIndex: 0, attempts: {}, failed: {}, introsSeen: [] };
    this.save();
  }

  private load(): ProgressData | null {
    try {
      const raw = this.storage.getItem(KEY);
      if (!raw) return null;
      const d = JSON.parse(raw) as Partial<ProgressData>;
      if (typeof d.playerId !== 'string') return null;
      return {
        playerId: d.playerId,
        experienced: d.experienced,
        currentIndex: typeof d.currentIndex === 'number' ? d.currentIndex : 0,
        attempts: d.attempts ?? {},
        failed: d.failed ?? {},
        introsSeen: d.introsSeen ?? [],
        finished: d.finished,
      };
    } catch {
      return null;
    }
  }

  save(): void {
    try {
      this.storage.setItem(KEY, JSON.stringify(this.data));
    } catch {
      // Depolama kapalıysa oyun yine de oynanır, ilerleme tutulmaz.
    }
  }

  setExperienced(v: boolean): void {
    this.data.experienced = v;
    this.save();
  }

  recordAttempt(levelId: string, won: boolean): void {
    this.data.attempts[levelId] = (this.data.attempts[levelId] ?? 0) + 1;
    if (!won) this.data.failed[levelId] = (this.data.failed[levelId] ?? 0) + 1;
    this.save();
  }

  attempts(levelId: string): number {
    return this.data.attempts[levelId] ?? 0;
  }

  failedAttempts(levelId: string): number {
    return this.data.failed[levelId] ?? 0;
  }

  advance(): void {
    this.data.currentIndex += 1;
    this.save();
  }

  setFinished(): void {
    this.data.finished = true;
    this.save();
  }

  markIntroSeen(o: Obstacle): void {
    if (!this.data.introsSeen.includes(o)) this.data.introsSeen.push(o);
    this.save();
  }

  introSeen(o: Obstacle): boolean {
    return this.data.introsSeen.includes(o);
  }
}
