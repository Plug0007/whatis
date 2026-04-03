'use client';

import { useEffect, useRef, useMemo } from 'react';

interface Props {
  words: { text: string; count: number }[];
}

const COLORS = ['#00a884', '#53bdeb', '#9f7aea', '#f6ad55', '#68d391', '#fc8181', '#ffed4a', '#e9edef'];

export default function WordCloud({ words }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const normalizedWords = useMemo(() => {
    if (words.length === 0) return [];
    const max = words[0].count;
    const min = words[words.length - 1]?.count || 1;
    return words.slice(0, 60).map(w => ({
      ...w,
      size: Math.max(11, Math.round(11 + ((w.count - min) / Math.max(max - min, 1)) * 36)),
    }));
  }, [words]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || normalizedWords.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.textBaseline = 'middle';

    const placed: { x: number; y: number; w: number; h: number }[] = [];

    const overlaps = (x: number, y: number, w: number, h: number) => {
      const pad = 6;
      return placed.some(p =>
        x < p.x + p.w + pad && x + w + pad > p.x && y < p.y + p.h + pad && y + h + pad > p.y
      );
    };

    const cx = W / 2;
    const cy = H / 2;

    for (let i = 0; i < normalizedWords.length; i++) {
      const { text, size } = normalizedWords[i];
      ctx.font = `${size % 3 === 0 ? 700 : 400} ${size}px system-ui, sans-serif`;
      const tw = ctx.measureText(text).width;
      const th = size + 4;
      const color = COLORS[i % COLORS.length];

      // Spiral outward from center
      let placed_ = false;
      for (let r = 0; r < Math.max(W, H); r += 4) {
        const angle = r * 0.7;
        const x = cx + r * Math.cos(angle) - tw / 2;
        const y = cy + r * Math.sin(angle) - th / 2;

        if (x < 4 || x + tw > W - 4 || y < 4 || y + th > H - 4) continue;
        if (!overlaps(x, y, tw, th)) {
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.75 + (i < 10 ? 0.25 : 0);
          ctx.fillText(text, x, y + th / 2);
          placed.push({ x, y, w: tw, h: th });
          placed_ = true;
          break;
        }
      }
      if (!placed_) break; // canvas full
    }
  }, [normalizedWords]);

  return (
    <canvas
      ref={canvasRef}
      width={680}
      height={320}
      className="w-full h-full rounded-lg"
      style={{ imageRendering: 'crisp-edges' }}
    />
  );
}
