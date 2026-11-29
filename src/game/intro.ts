// Engel tanıtım ekranları: ad, resim, RULES'taki tek cümlelik kural.
import { COLORS } from './render';
import type { Obstacle } from './flow';

export interface IntroSpec {
  title: string;
  sentence: string;
  image: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
}

function cell(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, alpha = 1): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x + 3, y + 3, size - 6, size - 6, size * 0.18);
  ctx.fill();
  ctx.restore();
}

function floor(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.fillStyle = '#ece9e2';
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 1, size - 2, size - 2, size * 0.12);
  ctx.fill();
}

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string): void {
  ctx.fillStyle = color;
  ctx.font = `bold ${Math.round(size)}px -apple-system, Segoe UI, Roboto, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
}

export const INTROS: Record<Obstacle, IntroSpec> = {
  iceDoor: {
    title: 'Ice Door',
    sentence: 'Üzerindeki sayı kadar blok çıkınca Ice Door açılır.',
    image: (ctx, w, h) => {
      const s = 44;
      const x0 = w / 2 - s * 1.5;
      const y0 = h / 2 - s / 2 + 8;
      for (let i = 0; i < 3; i++) floor(ctx, x0 + i * s, y0, s);
      cell(ctx, x0, y0, s, COLORS.red);
      cell(ctx, x0 + s, y0, s, COLORS.blue);
      ctx.fillStyle = '#bfe3f5';
      ctx.beginPath();
      ctx.roundRect(x0 + 2 * s + 4, y0 - 20, s - 8, 16, 6);
      ctx.fill();
      label(ctx, '2', x0 + 2.5 * s, y0 - 12, 13, '#1b3a4b');
    },
  },
  ghost: {
    title: 'Ghost Block',
    sentence: 'Bloklar hayaletin içinden geçer. Hayalet kendi çıkışından çıkar.',
    image: (ctx, w, h) => {
      const s = 44;
      const x0 = w / 2 - s * 1.5;
      const y0 = h / 2 - s / 2;
      for (let i = 0; i < 3; i++) floor(ctx, x0 + i * s, y0, s);
      cell(ctx, x0 + s, y0, s, COLORS.blue);
      cell(ctx, x0 + s, y0, s, '#ffffff', 0.5);
      cell(ctx, x0 + 0.4 * s, y0, s, COLORS.red);
      ctx.fillStyle = '#9aa1b1';
      ctx.font = '18px -apple-system, Segoe UI, Roboto, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('→', x0 + 2.5 * s, y0 + s / 2 + 6);
    },
  },
  counterGhost: {
    title: 'Sayaçlı Ghost',
    sentence: 'Sayı sıfırlanınca hayalet katılaşır.',
    image: (ctx, w, h) => {
      // Solda sayaçlı hayalet (yarı saydam, sayı 2), sağda katılaşmış hali (opak).
      const s = 44;
      const x0 = w / 2 - s * 1.5;
      const y0 = h / 2 - s / 2 + 8;
      for (let i = 0; i < 3; i++) floor(ctx, x0 + i * s, y0, s);
      cell(ctx, x0, y0, s, COLORS.blue);
      cell(ctx, x0, y0, s, '#ffffff', 0.5);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(x0 + s * 0.3, y0 - 20, s * 0.4, 16, 6);
      ctx.fill();
      label(ctx, '2', x0 + s * 0.5, y0 - 12, 13, '#1b3a4b');
      ctx.fillStyle = '#9aa1b1';
      ctx.font = '18px -apple-system, Segoe UI, Roboto, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('→', x0 + 1.5 * s, y0 + s / 2 + 6);
      cell(ctx, x0 + 2 * s, y0, s, COLORS.blue);
    },
  },
  shutter: {
    title: 'Shutter',
    sentence: 'Üzerindeki sayı kadar blok çıkınca örtü kalkar.',
    image: (ctx, w, h) => {
      const s = 44;
      const x0 = w / 2 - s * 1.5;
      const y0 = h / 2 - s / 2;
      for (let i = 0; i < 3; i++) floor(ctx, x0 + i * s, y0, s);
      cell(ctx, x0, y0, s, COLORS.green);
      ctx.fillStyle = '#6b7385';
      ctx.beginPath();
      ctx.roundRect(x0 + s + 2, y0 + 2, 2 * s - 4, s - 4, 8);
      ctx.fill();
      label(ctx, '2', x0 + 2 * s, y0 + s / 2, 18, '#f2f2f2');
    },
  },
  flipDoor: {
    title: 'Flip Door',
    sentence: 'Her çıkışta kapı açılır ya da kapanır.',
    image: (ctx, w, h) => {
      // Solda kapalı kapı (koyu, dönüş işareti), ortada ok, sağda açık kapı (renkli); ortada yeşil blok.
      const s = 44;
      const x0 = w / 2 - s * 1.5;
      const y0 = h / 2 - s / 2 + 8;
      for (let i = 0; i < 3; i++) floor(ctx, x0 + i * s, y0, s);
      cell(ctx, x0 + s, y0, s, COLORS.green);
      const door = (x: number, open: boolean): void => {
        ctx.fillStyle = open ? COLORS.green : '#3b3f4a';
        ctx.beginPath();
        ctx.roundRect(x + 4, y0 - 20, s - 8, 16, 6);
        ctx.fill();
        if (!open) label(ctx, '⟲', x + s / 2, y0 - 12, 13, '#c3c9d6');
      };
      door(x0, false);
      door(x0 + 2 * s, true);
      ctx.fillStyle = '#9aa1b1';
      ctx.font = '18px -apple-system, Segoe UI, Roboto, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('→', x0 + 1.5 * s, y0 - 8);
    },
  },
};
