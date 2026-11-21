import { blockCells, createGame } from '../core/board';
import { endDrag, moveDrag, startDrag, type Drag } from '../core/drag';
import { resolveTimeUp } from '../core/game';
import type { BlockState, ExitDef, GameState, LevelDef } from '../core/types';

export type Outcome = 'playing' | 'won' | 'lost';

export interface ExitEvent {
  block: BlockState;
  exit: ExitDef;
  fx: number;
  fy: number;
}

/**
 * Tek level'lık oyun oturumu. Parmak girişini ve süreyi yönetir, kural motorunu çağırır.
 * Saat dışarıdan verilir (nowMs), DOM bilmez.
 */
export class Session {
  state: GameState;
  drag: Drag | null = null;
  outcome: Outcome = 'playing';
  /** Çıkış animasyonu için bekleyen olaylar. Çizim katmanı okuyup temizler. */
  exits: ExitEvent[] = [];
  /** Olay alanları: ilk dokunuşa kadar inceleme süresi, çıkış zamanları, son kapının açıldığı an. */
  preTouchMs: number | null = null;
  exitTimesMs: number[] = [];
  lastGateOpenMs: number | null = null;
  private pointerId: number | null = null;
  private downCx = 0;
  private downCy = 0;
  private startedAt: number | null = null;
  private shownAtMs: number | null = null;
  private timeLimitMs: number;
  /** Tüm kapıların (Ice Door, Shutter) açılması için gereken en büyük çıkış sayısı. */
  private readonly lastGateCount: number;

  constructor(readonly level: LevelDef) {
    this.state = createGame(level);
    this.timeLimitMs = level.timeLimitSec * 1000;
    const counts = [...level.exits.map((e) => e.iceCount ?? 0), ...(level.shutters ?? []).map((s) => s.count)];
    this.lastGateCount = counts.length > 0 ? Math.max(...counts) : 0;
  }

  /** Tahta oyuncuya gösterildiği an (tanıtım ekranı kapandıktan sonra). */
  shownAt(nowMs: number): void {
    this.shownAtMs = nowMs;
  }

  get started(): boolean {
    return this.startedAt !== null;
  }

  elapsedMs(nowMs: number): number {
    if (this.startedAt === null) return 0;
    return Math.max(0, nowMs - this.startedAt);
  }

  remainingMs(nowMs: number): number {
    return Math.max(0, this.timeLimitMs - this.elapsedMs(nowMs));
  }

  blockAt(cx: number, cy: number): BlockState | null {
    const x = Math.floor(cx);
    const y = Math.floor(cy);
    for (const b of this.state.blocks) {
      if (b.exited) continue;
      if (blockCells(b).some((c) => c.x === x && c.y === y)) return b;
    }
    return null;
  }

  /** cx, cy: hücre biriminde parmak konumu. Bloğa dokunulduysa true. */
  pointerDown(pointerId: number, cx: number, cy: number, nowMs: number): boolean {
    if (this.outcome !== 'playing' || this.drag !== null) return false;
    const block = this.blockAt(cx, cy);
    if (!block) return false;
    const drag = startDrag(this.state, block.id);
    if (!drag) return false;
    this.drag = drag;
    this.pointerId = pointerId;
    this.downCx = cx;
    this.downCy = cy;
    if (this.startedAt === null) {
      this.startedAt = nowMs;
      this.preTouchMs = this.shownAtMs === null ? null : Math.round(Math.max(0, nowMs - this.shownAtMs));
    }
    return true;
  }

  pointerMove(pointerId: number, cx: number, cy: number, nowMs = 0): void {
    if (this.drag === null || pointerId !== this.pointerId) return;
    const blockId = this.drag.blockId;
    const tx = this.drag.startX + (cx - this.downCx);
    const ty = this.drag.startY + (cy - this.downCy);
    const r = moveDrag(this.state, this.drag, tx, ty);
    this.state = r.state;
    this.drag = r.drag;
    if (r.exited) {
      this.pointerId = null;
      const t = Math.round(this.elapsedMs(nowMs));
      this.exitTimesMs.push(t);
      if (this.lastGateCount > 0 && this.state.exitedCount === this.lastGateCount) this.lastGateOpenMs = t;
      if (r.exitInfo) {
        const block = this.state.blocks.find((b) => b.id === blockId)!;
        this.exits.push({ block, exit: r.exitInfo.exit, fx: r.exitInfo.fx, fy: r.exitInfo.fy });
      }
      if (this.state.status === 'won') this.outcome = 'won';
    }
  }

  pointerUp(pointerId: number): void {
    if (this.drag === null || pointerId !== this.pointerId) return;
    this.finishDrag();
  }

  private finishDrag(): void {
    if (this.drag === null) return;
    this.state = endDrag(this.state, this.drag).state;
    this.drag = null;
    this.pointerId = null;
  }

  /** Her karede çağrılır. Süre bittiyse sonucu belirler. */
  tick(nowMs: number): void {
    if (this.outcome !== 'playing' || this.startedAt === null) return;
    if (this.remainingMs(nowMs) > 0) return;
    this.finishDrag();
    this.outcome = resolveTimeUp(this.state);
  }

  /** Olay kaydı için deneme özeti. */
  summary(nowMs: number): { durationMs: number; moves: number; timeLeftMs: number; blocksLeft: number; ghostPasses: number } {
    return {
      durationMs: Math.round(Math.min(this.elapsedMs(nowMs), this.timeLimitMs)),
      moves: this.state.moves,
      timeLeftMs: Math.round(this.remainingMs(nowMs)),
      blocksLeft: this.state.blocks.filter((b) => !b.exited).length,
      ghostPasses: this.state.ghostPasses,
    };
  }

  restart(): void {
    this.state = createGame(this.level);
    this.drag = null;
    this.pointerId = null;
    this.startedAt = null;
    this.shownAtMs = null;
    this.preTouchMs = null;
    this.exitTimesMs = [];
    this.lastGateOpenMs = null;
    this.outcome = 'playing';
    this.exits = [];
  }
}
