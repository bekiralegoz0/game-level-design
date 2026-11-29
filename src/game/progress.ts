// Tarayıcıda saklanan ilerleme. Kişisel veri yok: yalnızca rastgele oyuncu kimliği.
import type { Obstacle, Resolution } from './flow';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface ProgressData {
  playerId: string;
  experienced?: boolean;
  /** Eski kayıt biçimi: sıralı listedeki konum. Yeni kayıtlarda 0 kalır, 'resolved' kullanılır. */
  currentIndex: number;
  /** Kazanılan ya da geçilen level'lar, kimliğe göre. Sıra ve sürüm değişse de korunur. */
  resolved: Record<string, Resolution>;
  attempts: Record<string, number>;
  failed: Record<string, number>;
  introsSeen: Obstacle[];
  finished?: boolean;
}

const KEY = 'gb.progress.v1';

export interface ProgressOptions {
  /** Depo anahtarı; deney turları kendi anahtarında ilerler (ana paket etkilenmez). */
  key?: string;
  /** Yeni depo açılırken kullanılacak oyuncu kimliği (ana depoyla paylaşmak için). Var olan depoyu ezmez. */
  playerId?: string;
}

export function randomId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export class ProgressStore {
  data: ProgressData;

  private readonly key: string;

  constructor(private readonly storage: StorageLike, makeId: () => string = randomId, opts: ProgressOptions = {}) {
    this.key = opts.key ?? KEY;
    this.data = this.load() ?? { playerId: opts.playerId ?? makeId(), currentIndex: 0, resolved: {}, attempts: {}, failed: {}, introsSeen: [] };
    this.save();
  }

  private load(): ProgressData | null {
    try {
      const raw = this.storage.getItem(this.key);
      if (!raw) return null;
      const d = JSON.parse(raw) as Partial<ProgressData>;
      if (typeof d.playerId !== 'string') return null;
      return {
        playerId: d.playerId,
        experienced: d.experienced,
        currentIndex: typeof d.currentIndex === 'number' ? d.currentIndex : 0,
        resolved: d.resolved ?? {},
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
      this.storage.setItem(this.key, JSON.stringify(this.data));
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

  /** Eski kayıtlardan gelen sıra: bu konuma kadarki level'lar çözülmüş sayılır. */
  get pendingIndex(): number {
    return this.data.currentIndex;
  }

  markResolved(levelId: string, how: Resolution): void {
    this.data.resolved[levelId] = how;
    this.save();
  }

  resetProgress(): void {
    this.data.resolved = {};
    this.data.currentIndex = 0;
    this.data.finished = false;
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
