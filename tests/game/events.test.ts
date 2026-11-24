import { describe, expect, it } from 'vitest';
import { EventLogger, type EventInput } from '../../src/game/events';

class MemoryStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null {
    return this.map.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    this.map.set(k, v);
  }
  removeItem(k: string): void {
    this.map.delete(k);
  }
}

function make(opts: { ok?: boolean; url?: string | null } = {}) {
  const storage = new MemoryStorage();
  const sent: unknown[] = [];
  let ok = opts.ok ?? true;
  const fetchFn = async (_url: string, init: { body: string }) => {
    sent.push(JSON.parse(init.body));
    if (!ok) throw new Error('ağ yok');
    return { ok: true } as Response;
  };
  const beacons: unknown[] = [];
  const logger = new EventLogger({
    url: opts.url === undefined ? 'https://example.test/exec' : opts.url,
    storage,
    fetchFn: fetchFn as unknown as typeof fetch,
    beaconFn: (_u, body) => {
      beacons.push(JSON.parse(String(body)));
      return true;
    },
    now: () => 1234,
    common: { playerId: 'p1', sessionId: 's1', build: 'abc', isTest: false, experienced: true, device: 'test' },
  });
  return { logger, storage, sent, beacons, setOk: (v: boolean) => (ok = v) };
}

const levelEnd: EventInput = {
  event: 'level_end',
  levelId: 'L01',
  levelVersion: 1,
  variant: 'a',
  order: 1,
  attemptNo: 1,
  result: 'win',
  preTouchMs: 500,
  durationMs: 9000,
  moves: 5,
  timeLeftMs: 31000,
  blocksLeft: 0,
  exitTimesMs: [1000, 2000],
  lastGateOpenMs: null,
  ghostPasses: 0,
};

describe('olay kaydı', () => {
  it('olay ortak alanlarla gönderilir ve kuyruk boşalır', async () => {
    const { logger, sent, storage } = make();
    logger.log(levelEnd);
    await logger.flush();
    expect(sent).toHaveLength(1);
    const body = sent[0] as { events: Record<string, unknown>[] };
    expect(body.events[0]).toMatchObject({ playerId: 'p1', sessionId: 's1', build: 'abc', isTest: false, experienced: true, ts: 1234, event: 'level_end', levelId: 'L01', levelVersion: 1, variant: 'a' });
    expect(logger.pending).toBe(0);
    expect(storage.getItem('gb.events.queue')).toBe('[]');
  });

  it('gönderim başarısız olursa kuyrukta kalır ve sonra yeniden denenir', async () => {
    const { logger, sent, setOk, storage } = make({ ok: false });
    logger.log(levelEnd);
    await logger.flush();
    expect(logger.pending).toBe(1);
    expect(JSON.parse(storage.getItem('gb.events.queue')!)).toHaveLength(1);
    setOk(true);
    await logger.flush();
    expect(logger.pending).toBe(0);
    expect(sent).toHaveLength(2);
  });

  it('kuyruk depodan geri yüklenir', async () => {
    const { logger, storage } = make({ ok: false });
    logger.log(levelEnd);
    await logger.flush();
    const again = new EventLogger({
      url: 'https://example.test/exec',
      storage,
      fetchFn: (async () => ({ ok: true })) as unknown as typeof fetch,
      now: () => 1,
      common: { playerId: 'p1', sessionId: 's2', build: 'abc', isTest: false, experienced: true, device: 'test' },
    });
    expect(again.pending).toBe(1);
    await again.flush();
    expect(again.pending).toBe(0);
  });

  it('sayfa kapanırken kalanlar beacon ile gönderilir', () => {
    const { logger, beacons } = make({ ok: false });
    logger.log(levelEnd);
    logger.beacon();
    expect(beacons).toHaveLength(1);
    expect(logger.pending).toBe(0);
  });

  it('adres yoksa olaylar kuyrukta birikir, gönderim denenmez', async () => {
    const { logger, sent } = make({ url: null });
    logger.log(levelEnd);
    await logger.flush();
    expect(sent).toHaveLength(0);
    expect(logger.pending).toBe(1);
  });

  it('isTest ortak alanı her olaya yazılır', async () => {
    const storage = new MemoryStorage();
    const sent: { events: { isTest: boolean }[] }[] = [];
    const logger = new EventLogger({
      url: 'u',
      storage,
      fetchFn: (async (_u: string, init: { body: string }) => {
        sent.push(JSON.parse(init.body));
        return { ok: true };
      }) as unknown as typeof fetch,
      now: () => 1,
      common: { playerId: 'p', sessionId: 's', build: 'b', isTest: true, experienced: null, device: 'd' },
    });
    logger.log({ event: 'session_start' });
    await logger.flush();
    expect(sent[0]!.events[0]!.isTest).toBe(true);
  });
});

describe('olay şeması v2', () => {
  it('her kayıt schemaVersion taşır, hamle kaydı gövdede kısa anahtarlıdır', async () => {
    const { logger, sent } = make();
    logger.log({ ...levelEnd, moveLog: [{ t: 600, b: 'A', k: 'm', f: [0, 0], o: [0, 1] }], moveLogDropped: 0 });
    await logger.flush();
    const body = sent[0] as { events: Record<string, unknown>[] };
    expect(body.events[0]!.schemaVersion).toBe(2);
    expect(body.events[0]!.moveLog).toEqual([{ t: 600, b: 'A', k: 'm', f: [0, 0], o: [0, 1] }]);
    expect(body.events[0]!.moveLogDropped).toBe(0);
  });

  it('depolama kotası dolunca en eski kayıtların hamle kaydı silinir ve tekrar denenir', () => {
    const { logger, storage } = make({ ok: false });
    let fail = false;
    const original = storage.setItem.bind(storage);
    storage.setItem = (k: string, v: string): void => {
      if (fail && v.includes('"moveLog"')) throw new Error('QuotaExceededError');
      original(k, v);
    };
    logger.log({ ...levelEnd, attemptNo: 1, moveLog: [{ t: 1, b: 'A', k: 'm', f: [0, 0], o: [0, 1] }] });
    logger.log({ ...levelEnd, attemptNo: 2, moveLog: [{ t: 2, b: 'B', k: 'n', f: [0, 0], o: [0, 0] }] });
    fail = true;
    logger.log({ ...levelEnd, attemptNo: 3 });
    const saved = JSON.parse(storage.getItem('gb.events.queue')!) as Record<string, unknown>[];
    expect(saved).toHaveLength(3);
    expect(saved[0]!.moveLog).toBeUndefined();
    expect(saved[0]!.moveLogDropped).toBe(-1);
    expect(saved[1]!.moveLog).toBeUndefined();
    expect(logger.pending).toBe(3);
  });
});
