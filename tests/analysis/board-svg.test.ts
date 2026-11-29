import { describe, expect, it } from 'vitest';
import { renderBoardSvg } from '../../src/analysis/board-svg';
import { board, exit, shutter } from '../helpers';

const level = board(['AB#', '.GG', 'CC.'], { A: 'red', B: 'blue', G: 'green', C: 'yellow' }, {
  ghosts: ['G'],
  exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'top', 1, 0, 1, 2), exit('ec', 'yellow', 'bottom', 0, 2, 2)],
  shutters: [shutter('s1', 1, 1, 2, 1, 3)],
});

const count = (svg: string, re: RegExp): number => (svg.match(re) ?? []).length;

describe('tahta SVG', () => {
  const svg = renderBoardSvg(level, { title: 'Test <1>' });

  it('zemin, duvar, çıkış, blok ve Shutter öğeleri veri niteliğiyle sayılır', () => {
    expect(count(svg, /class="cell"/g)).toBe(8);
    expect(count(svg, /class="wall"/g)).toBe(1);
    expect(count(svg, /class="exit( ice)?" data-exit=/g)).toBe(3);
    expect(count(svg, /<g class="block/g)).toBe(4);
    expect(count(svg, /data-shutter="s1"/g)).toBe(1);
    expect(svg).toContain('class="shutter-count"');
    expect(svg).toContain('>3</text>');
  });

  it('Ice Door sayısı yazılır, ghost yarı saydam ve kesik çizgili', () => {
    expect(svg).toContain('class="exit ice" data-exit="eb"');
    expect(svg).toContain('class="ice-count"');
    expect(svg).toMatch(/<g class="block ghost" data-block="G" data-color="green" fill-opacity="0.45">/);
    expect(count(svg, /stroke-dasharray="4 3"/g)).toBe(2);
  });

  it('çıkışlar tahtanın dışında çizilir', () => {
    const boardX = parseFloat(/class="cell" data-x="0" data-y="0" x="([\d.]+)"/.exec(svg)![1]!);
    const exitX = parseFloat(/data-exit="ea"[^>]* x="([\d.]+)"/.exec(svg)![1]!);
    expect(exitX).toBeLessThan(boardX);
    const bottomY = parseFloat(/data-exit="ec"[^>]* y="([\d.]+)"/.exec(svg)![1]!);
    const lastCellY = parseFloat(/class="cell" data-x="2" data-y="2" x="[\d.]+" y="([\d.]+)"/.exec(svg)![1]!);
    expect(bottomY).toBeGreaterThan(lastCellY);
  });

  it('başlık kaçışlanır, kimlikler yazılır, çıktı deterministik', () => {
    expect(svg).toContain('Test &lt;1&gt;');
    expect(svg).not.toContain('<1>');
    expect(count(svg, /class="block-id"/g)).toBe(4);
    expect(renderBoardSvg(level, { title: 'Test <1>' })).toBe(svg);
    expect(renderBoardSvg(level, { showIds: false })).not.toContain('class="block-id"');
  });

  it('ısı katmanı: en yüksek değer en koyu, değer etiketi var', () => {
    const hot = renderBoardSvg(level, { heat: { A: 2, B: 0.5 } });
    expect(hot).toContain('class="heat" data-block="A"');
    expect(hot).toMatch(/data-block="A"[^>]*fill-opacity="0\.70"/);
    expect(hot).toMatch(/data-block="B"[^>]*fill-opacity="0\.25"/);
    expect(hot).toContain('>2.0</text>');
    expect(renderBoardSvg(level)).not.toContain('class="heat"');
  });

  it('sayaçlı ghost: sayı yazılır ve data-counter taşır', () => {
    const lvl = board(['AG.'], { A: 'red', G: 'green' }, { ghosts: ['G'], ghostCounters: { G: 2 }, exits: [exit('ea', 'red', 'left', 0, 0), exit('eg', 'green', 'right', 2, 0)] });
    const svg = renderBoardSvg({ ...lvl, levelId: 'L08', order: 8, variant: 'a', version: 1, status: 'draft' }, { cell: 20 });
    expect(svg).toMatch(/<g class="block ghost" data-block="G" data-color="green" data-counter="2"/);
    expect(svg).toMatch(/class="ghost-count"[^>]*>2</);
  });
});

describe('Flip Door çizimi', () => {
  it('kapalı kapı nötr dolgu, renk konturu ve ~ işaretiyle çizilir', () => {
    const lvl = board(['A.'], { A: 'red' }, { exits: [exit('ef', 'red', 'right', 1, 0, 1, { flip: true })] });
    const svg = renderBoardSvg(lvl);
    expect(svg).toContain('class="exit flip" data-exit="ef"');
    expect(svg).toContain('class="flip-mark"');
    expect(svg).toContain('>~</text>');
  });
});

