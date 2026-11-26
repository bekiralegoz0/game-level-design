import { describe, expect, it } from 'vitest';
import { beforeAfterChart, flowChart, funnelChart } from '../../src/analysis/charts';

describe('rapor grafikleri', () => {
  it('huni: aşama etiketleri, genişlikler azalır, kalan sayı yazılır', () => {
    const svg = funnelChart('Huni', [{ label: 'Şema', count: 1255 }, { label: 'Çözülebilir', count: 1144 }, { label: 'Sim', count: 39 }], 5);
    expect(svg).toContain('<svg');
    expect(svg).toContain('Şema');
    expect(svg).toContain('1255');
    expect(svg).toContain('Kalan 5');
    const widths = [...svg.matchAll(/<rect[^>]*class="stage"[^>]*width="([\d.]+)"/g)].map((m) => Number(m[1]));
    expect(widths).toHaveLength(3);
    expect(widths[0]).toBeGreaterThan(widths[1]!);
    expect(widths[1]).toBeGreaterThan(widths[2]!);
  });

  it('önce/sonra: iki çubuk, null yerine tire', () => {
    const svg = beforeAfterChart('Sayaç', [{ label: 'İndeks', before: 3, after: 5.2 }, { label: 'Kilit payı', before: null, after: 0.2 }]);
    expect((svg.match(/class="before"/g) ?? []).length).toBe(1);
    expect((svg.match(/class="after"/g) ?? []).length).toBe(2);
    expect(svg).toContain('–');
    expect(svg).toContain('5.2');
  });

  it('akış: düğüm sayısı kadar kutu, ok sayısı bir eksik', () => {
    const svg = flowChart('Hat', ['Sheet', 'pull', 'check', 'difficulty', 'cards', 'deploy', 'analyze']);
    expect((svg.match(/class="node"/g) ?? []).length).toBe(7);
    expect((svg.match(/class="arrow"/g) ?? []).length).toBe(6);
  });
});
