import { describe, expect, it } from 'vitest';
import { gateStructure } from '../../src/solver/gates';
import { scanOrders } from '../../src/solver/orders';
import { board, exit, shutter } from '../helpers';

describe('kapı yapısı', () => {
  it('iki bölme: borçlu Ice Door, arz başka bölmeden, ardındaki bloklar', () => {
    // Sol bölme: kırmızı A ve D, sayaç 4 Ice Door. Sağ bölme: dört serbest blok. Aradaki duvar sütunu.
    const level = board(['A#BC', 'D#EF', '.#..'], { A: 'red', D: 'red', B: 'blue', C: 'green', E: 'yellow', F: 'purple' }, {
      exits: [
        exit('ice', 'red', 'left', 0, 0, 2, 4),
        exit('eb', 'blue', 'top', 2, 0),
        exit('ec', 'green', 'top', 3, 0),
        exit('ee', 'yellow', 'bottom', 2, 2),
        exit('ef', 'purple', 'bottom', 3, 2),
      ],
    });
    const orders = scanOrders(level);
    expect(orders.status).toBe('complete');
    const g = gateStructure(level, orders);
    expect(g.regions).toHaveLength(2);
    expect(g.gates).toHaveLength(1);
    const gate = g.gates[0]!;
    expect(gate).toMatchObject({ id: 'ice', kind: 'ice', count: 4, color: 'red', debt: 4, reachable: true });
    expect(gate.regionSupply).toEqual([]);
    expect(gate.globalSupply.sort()).toEqual(['B', 'C', 'E', 'F']);
    expect(gate.blocksBehind.sort()).toEqual(['A', 'D']);
    expect(gate.mustExitBefore).toEqual(['B', 'C', 'E', 'F']);
    expect(gate.mayExitBefore).toEqual(['B', 'C', 'E', 'F']);
    expect(g.regions.find((r) => r.id === gate.region)!.blocks.sort()).toEqual(['A', 'D']);
  });

  it('aynı bölmede arz varsa borç düşer', () => {
    const level = board(['A..', 'B..'], { A: 'red', B: 'blue' }, { exits: [exit('ea', 'red', 'left', 0, 0, 1, 1), exit('eb', 'blue', 'left', 0, 1)] });
    const g = gateStructure(level, scanOrders(level));
    const gate = g.gates[0]!;
    expect(gate.regionSupply).toEqual(['B']);
    expect(gate.debt).toBe(0);
    expect(gate.blocksBehind).toEqual(['A']);
    expect(gate.mustExitBefore).toEqual(['B']);
  });

  it('toplam bloktan büyük sayaç açılamaz', () => {
    const level = board(['A.'], { A: 'red' }, { exits: [exit('e', 'red', 'right', 1, 0, 1, 5)] });
    const g = gateStructure(level, scanOrders(level));
    expect(g.gates[0]).toMatchObject({ count: 5, reachable: false, debt: 5, globalSupply: [], mustExitBefore: [], mayExitBefore: [] });
  });

  it('Shutter kapısı: örtü altındaki blok ardında, bölgedeki diğer blok arz', () => {
    const level = board(['A.B'], { A: 'red', B: 'blue' }, {
      exits: [exit('ea', 'red', 'left', 0, 0), exit('eb', 'blue', 'right', 2, 0)],
      shutters: [shutter('s', 2, 0, 1, 1, 1)],
    });
    const g = gateStructure(level, scanOrders(level));
    const gate = g.gates[0]!;
    expect(gate).toMatchObject({ id: 's', kind: 'shutter', count: 1, color: null, debt: 0, reachable: true });
    expect(gate.blocksBehind).toEqual(['B']);
    expect(gate.regionSupply).toEqual(['A']);
    expect(gate.mustExitBefore).toEqual(['A']);
  });

  it('ghost hücreleri bölge sınırıdır', () => {
    const level = board(['AG.'], { A: 'red', G: 'blue' }, { ghosts: ['G'], exits: [exit('ea', 'red', 'right', 2, 0), exit('eg', 'blue', 'left', 0, 0)] });
    const g = gateStructure(level, scanOrders(level));
    expect(g.regions).toHaveLength(2);
    expect(g.gates).toEqual([]);
  });
});
