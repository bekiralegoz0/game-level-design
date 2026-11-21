// Olay kaydı: kuyruk tarayıcıda saklanır, Apps Script'e text/plain gövdeyle POST edilir (ön kontrol isteği yok).
// Başarısız gönderim kuyrukta kalır ve yeniden denenir. Sayfa kapanırken kalanlar sendBeacon ile gider.
import type { StorageLike } from './progress';

export type EventName = 'session_start' | 'level_start' | 'level_end';
export type AttemptResult = 'win' | 'fail_time' | 'skip' | 'quit' | 'restart';

export interface CommonFields {
  playerId: string;
  sessionId: string;
  build: string;
  isTest: boolean;
  experienced: boolean | null;
  device: string;
}

export interface EventInput {
  event: EventName;
  levelId?: string;
  levelVersion?: number;
  variant?: string;
  order?: number;
  attemptNo?: number;
  result?: AttemptResult;
  preTouchMs?: number | null;
  durationMs?: number;
  moves?: number;
  timeLeftMs?: number;
  blocksLeft?: number;
  exitTimesMs?: number[];
  lastGateOpenMs?: number | null;
  ghostPasses?: number;
}

export type EventRecord = CommonFields & EventInput & { ts: number };

export interface LoggerOptions {
  url: string | null;
  storage: StorageLike;
  common: CommonFields;
  fetchFn?: typeof fetch;
  beaconFn?: (url: string, body: string) => boolean;
  now?: () => number;
  /** Yeniden deneme zamanlayıcısı. Testte verilmez. */
  schedule?: (fn: () => void, ms: number) => void;
}

const QUEUE_KEY = 'gb.events.queue';
const MAX_QUEUE = 500;

export class EventLogger {
  private queue: EventRecord[] = [];
  private sending = false;
  private retryMs = 2000;
  private retryScheduled = false;
  private readonly url: string | null;
  private readonly storage: StorageLike;
  private readonly fetchFn: typeof fetch | undefined;
  private readonly beaconFn: ((url: string, body: string) => boolean) | undefined;
  private readonly now: () => number;
  private readonly schedule: ((fn: () => void, ms: number) => void) | undefined;
  readonly common: CommonFields;

  constructor(opts: LoggerOptions) {
    this.url = opts.url;
    this.storage = opts.storage;
    this.common = opts.common;
    this.fetchFn = opts.fetchFn;
    this.beaconFn = opts.beaconFn;
    this.now = opts.now ?? Date.now;
    this.schedule = opts.schedule;
    this.queue = this.load();
  }

  get pending(): number {
    return this.queue.length;
  }

  private load(): EventRecord[] {
    try {
      const raw = this.storage.getItem(QUEUE_KEY);
      const list = raw ? (JSON.parse(raw) as EventRecord[]) : [];
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  private save(): void {
    try {
      this.storage.setItem(QUEUE_KEY, JSON.stringify(this.queue));
    } catch {
      // Depolama yoksa kuyruk bellekte kalır.
    }
  }

  log(input: EventInput): void {
    const record: EventRecord = { ...this.common, ...input, ts: this.now() };
    this.queue.push(record);
    if (this.queue.length > MAX_QUEUE) this.queue.splice(0, this.queue.length - MAX_QUEUE);
    this.save();
    void this.flush();
  }

  /** Kuyruğu göndermeyi dener. Başarılıysa true. */
  async flush(): Promise<boolean> {
    if (!this.url || !this.fetchFn || this.sending || this.queue.length === 0) return false;
    this.sending = true;
    const batch = this.queue.slice();
    try {
      const res = await this.fetchFn(this.url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ events: batch }),
        redirect: 'follow',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      this.queue = this.queue.slice(batch.length);
      this.save();
      this.retryMs = 2000;
      this.sending = false;
      if (this.queue.length > 0) void this.flush();
      return true;
    } catch {
      this.sending = false;
      this.scheduleRetry();
      return false;
    }
  }

  private scheduleRetry(): void {
    if (!this.schedule || this.retryScheduled) return;
    this.retryScheduled = true;
    const wait = this.retryMs;
    this.retryMs = Math.min(this.retryMs * 2, 60_000);
    this.schedule(() => {
      this.retryScheduled = false;
      void this.flush();
    }, wait);
  }

  /** Sayfa kapanırken: kalanları en iyi çabayla gönderir. */
  beacon(): void {
    if (!this.url || !this.beaconFn || this.queue.length === 0) return;
    const body = JSON.stringify({ events: this.queue });
    if (this.beaconFn(this.url, body)) {
      this.queue = [];
      this.save();
    }
  }
}
