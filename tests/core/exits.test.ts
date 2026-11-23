import { describe, expect, it } from 'vitest';
import { createGame, getBlock } from '../../src/core/board';
import { endDrag, moveDrag, startDrag } from '../../src/core/drag';
import { board, exit } from '../helpers';

function push(level: ReturnType<typeof board>, id: string, tx: number, ty: number) {
  const game = createGame(level);
  const drag = startDrag(game, id)!;
  return moveDrag(game, drag, tx, ty);
}

describe('çıkışlar (RULES 4)', () => {
  it('blok kendi rengindeki çıkıştan çıkar', () => {
    const level = board(['.A'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 1, 0)] });
    const r = push(level, 'A', 2, 0);
    expect(r.exited).toBe(true);
    expect(r.drag).toBeNull();
    expect(getBlock(r.state, 'A').exited).toBe(true);
    expect(r.state.exitedCount).toBe(1);
  });

  it('blok başka renkteki çıkıştan çıkamaz', () => {
    const level = board(['.A'], { A: 'red' }, { exits: [exit('e', 'blue', 'right', 1, 0)] });
    const r = push(level, 'A', 2, 0);
    expect(r.exited).toBe(false);
    expect(r.drag!.fx).toBeCloseTo(1);
  });

  it('çıkışa bakan kenarı çıkıştan uzun olan blok çıkamaz', () => {
    const level = board(['.A', '.A'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 1, 0)] });
    const r = push(level, 'A', 2, 0);
    expect(r.exited).toBe(false);
    expect(r.drag!.fx).toBeCloseTo(1);
  });

  it('çıkışa değmek yetmez, blok itilmeden çıkmaz', () => {
    const level = board(['A.'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 1, 0)] });
    const r = push(level, 'A', 1, 0);
    expect(r.exited).toBe(false);
    const end = endDrag(r.state, r.drag!);
    expect(getBlock(end.state, 'A').exited).toBe(false);
    expect(getBlock(end.state, 'A').x).toBe(1);
  });

  it('yarım hücre dışarı itilince çıkış başlar ve tamamlanır', () => {
    const level = board(['.A'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 1, 0)] });
    const r = push(level, 'A', 1.5, 0);
    expect(r.exited).toBe(true);
    expect(getBlock(r.state, 'A').exited).toBe(true);
  });

  it('yarım hücreden az itilip geri çekilirse çıkmaz', () => {
    const level = board(['.A'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 1, 0)] });
    const r = push(level, 'A', 1.3, 0);
    expect(r.exited).toBe(false);
    const r2 = moveDrag(r.state, r.drag!, 1, 0);
    expect(r2.exited).toBe(false);
    const end = endDrag(r2.state, r2.drag!);
    expect(getBlock(end.state, 'A').exited).toBe(false);
    expect(getBlock(end.state, 'A').x).toBe(1);
  });

  it('yarım hücreden az itilip bırakılırsa en yakın hücreye döner', () => {
    const level = board(['.A'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 1, 0)] });
    const r = push(level, 'A', 1.3, 0);
    const end = endDrag(r.state, r.drag!);
    expect(getBlock(end.state, 'A').exited).toBe(false);
    expect(getBlock(end.state, 'A').x).toBe(1);
    expect(end.moved).toBe(false);
  });

  it('kenarın tamamı çıkış hizasında değilse çıkamaz', () => {
    // Çıkış 0. satırda, blok 1. satırda.
    const level = board(['..', '.A'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 1, 0)] });
    const r = push(level, 'A', 2, 1);
    expect(r.exited).toBe(false);
  });

  it('dar blok geniş çıkışın her konumundan çıkabilir', () => {
    const level = board(['..', '.A'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 1, 0, 2)] });
    expect(push(level, 'A', 2, 1).exited).toBe(true);
    const level2 = board(['.A', '..'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 1, 0, 2)] });
    expect(push(level2, 'A', 2, 0).exited).toBe(true);
  });

  it('L bloğunun izdüşümü çıkışa sığmıyorsa çıkamaz, sığıyorsa çıkar', () => {
    const rows = ['.A', 'AA'];
    const narrow = board(rows, { A: 'red' }, { exits: [exit('e', 'red', 'right', 1, 0)] });
    expect(push(narrow, 'A', 1, 0).exited).toBe(false);
    const wide = board(rows, { A: 'red' }, { exits: [exit('e', 'red', 'right', 1, 0, 2)] });
    expect(push(wide, 'A', 1, 0).exited).toBe(true);
  });

  it('dört kenardan da çıkılabilir', () => {
    const left = board(['A.'], { A: 'red' }, { exits: [exit('e', 'red', 'left', 0, 0)] });
    expect(push(left, 'A', -1, 0).exited).toBe(true);
    const top = board(['A', '.'], { A: 'red' }, { exits: [exit('e', 'red', 'top', 0, 0)] });
    expect(push(top, 'A', 0, -1).exited).toBe(true);
    const bottom = board(['.', 'A'], { A: 'red' }, { exits: [exit('e', 'red', 'bottom', 0, 1)] });
    expect(push(bottom, 'A', 0, 2).exited).toBe(true);
  });

  it('iç duvara bakan kenarda da çıkış olabilir', () => {
    const level = board(['A#.'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 0, 0)] });
    expect(push(level, 'A', 1, 0).exited).toBe(true);
  });

  it('büyük blok da tek çıkış sayılır', () => {
    const level = board(['AAA'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 2, 0)] });
    const r = push(level, 'A', 1, 0);
    expect(r.exited).toBe(true);
    expect(r.state.exitedCount).toBe(1);
  });

  it('aynı renkte birden fazla çıkış olabilir', () => {
    const level = board(['A.', 'B.'], { A: 'red', B: 'red' }, {
      exits: [exit('e1', 'red', 'left', 0, 0), exit('e2', 'red', 'left', 0, 1)],
    });
    expect(push(level, 'B', -1, 1).exited).toBe(true);
  });

  it('çıkışın tahta kenarında olmaması hatadır', () => {
    const level = board(['A..'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 0, 0)] });
    expect(() => createGame(level)).toThrow(/e/);
  });
});

describe('iç duvar çıkışı (RULES 12)', () => {
  // Kırmızı çıkış iç duvarın üstünde, sağ tarafa (bottom): A çıkışın gerisinde, B öbür bölmede.
  const level = board(['A.', '#.', 'B.'], { A: 'red', B: 'red' }, { exits: [exit('e', 'red', 'bottom', 0, 0)] });

  it('çıkışın gerisindeki blok çıkar', () => {
    const r = push(level, 'A', 0, 1);
    expect(r.exited).toBe(true);
  });

  it('çıkışın öbür tarafındaki aynı renkli blok o çıkıştan çıkamaz, yerinde kalır', () => {
    const r = push(level, 'B', 0, 3);
    expect(r.exited).toBe(false);
    expect(r.drag!.fy).toBeCloseTo(2);
    expect(getBlock(r.state, 'B').exited).toBe(false);
  });
});

describe('aynı şeritte iki çıkış (frame ve iç duvar)', () => {
  // Mavi A üstte, altındaki iç duvarın üstünde iç çıkış (e_inner); aynı sütunun en altında frame çıkışı (e_frame).
  // Level sırasında frame çıkışı önce gelse de blok en yakın çıkıştan çıkar.
  const exits = [exit('e_frame', 'blue', 'bottom', 0, 2), exit('e_inner', 'blue', 'bottom', 0, 0)];

  it('iç duvar çıkışının üstündeki blok ondan çıkar, frame çıkışı onu gölgelemez', () => {
    const level = board(['A.', '#.', '..'], { A: 'blue' }, { exits });
    const r = push(level, 'A', 0, 1);
    expect(r.exited).toBe(true);
    expect(r.exitInfo?.exit.id).toBe('e_inner');
  });

  it('altta kalan blok frame çıkışından çıkar', () => {
    const level = board(['..', '#.', 'A.'], { A: 'blue' }, { exits });
    const r = push(level, 'A', 0, 3);
    expect(r.exited).toBe(true);
    expect(r.exitInfo?.exit.id).toBe('e_frame');
  });

  it('kapalı Ice Door öndeyse arkadaki açık çıkışa doğru kayar ama iç duvar engeller', () => {
    const level = board(['A.', '#.', '..'], { A: 'blue' }, {
      exits: [exit('e_frame', 'blue', 'bottom', 0, 2), exit('e_inner', 'blue', 'bottom', 0, 0, 1, 1)],
    });
    const r = push(level, 'A', 0, 3);
    expect(r.exited).toBe(false);
    expect(r.drag!.fy).toBeCloseTo(0);
  });
});
