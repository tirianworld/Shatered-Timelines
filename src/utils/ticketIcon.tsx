import React, { useEffect, useState } from 'react';
import { TIEFLING_TICKET_ICON } from '../data/gameContent';

const transparentTicketCache = new Map<string, string>();

/**
 * Elimina únicamente el fondo negro exterior conectado a los bordes de la imagen
 * mediante BFS, conservando intacto el interior oscuro y los bordes dorados del tiquet.
 */
function stripOuterBlackBackground(src: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      try {
        const size = 192;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const imageData = ctx.getImageData(0, 0, size, size);
        const data = imageData.data;
        const total = size * size;
        const visited = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const isDarkBg = (idx: number) => {
          const p = idx * 4;
          const maxCh = Math.max(data[p], data[p + 1], data[p + 2]);
          return maxCh <= 34;
        };

        const pushIfBg = (idx: number) => {
          if (visited[idx]) return;
          if (!isDarkBg(idx)) return;
          visited[idx] = 1;
          queue[tail++] = idx;
        };

        for (let x = 0; x < size; x++) {
          pushIfBg(x);
          pushIfBg((size - 1) * size + x);
        }
        for (let y = 0; y < size; y++) {
          pushIfBg(y * size);
          pushIfBg(y * size + (size - 1));
        }

        while (head < tail) {
          const idx = queue[head++];
          const p = idx * 4;
          data[p + 3] = 0;

          const x = idx % size;
          const y = (idx - x) / size;
          if (x > 0) pushIfBg(idx - 1);
          if (x < size - 1) pushIfBg(idx + 1);
          if (y > 0) pushIfBg(idx - size);
          if (y < size - 1) pushIfBg(idx + size);
        }

        // Suavizado sutil de 1px en el contorno entre transparencia y borde dorado
        for (let y = 1; y < size - 1; y++) {
          for (let x = 1; x < size - 1; x++) {
            const idx = y * size + x;
            if (visited[idx]) continue;
            const p = idx * 4;
            const maxCh = Math.max(data[p], data[p + 1], data[p + 2]);
            if (
              maxCh < 75 &&
              (visited[idx - 1] || visited[idx + 1] || visited[idx - size] || visited[idx + size])
            ) {
              data[p + 3] = Math.round(data[p + 3] * 0.45);
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);
        const result = canvas.toDataURL('image/png');
        transparentTicketCache.set(src, result);
        resolve(result);
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

export function useTransparentTicketIcon(src: string = TIEFLING_TICKET_ICON): string {
  const [resolved, setResolved] = useState<string>(() => transparentTicketCache.get(src) || src);

  useEffect(() => {
    const cached = transparentTicketCache.get(src);
    if (cached) {
      setResolved(cached);
      return;
    }
    let active = true;
    stripOuterBlackBackground(src).then((out) => {
      if (active) setResolved(out);
    });
    return () => {
      active = false;
    };
  }, [src]);

  return resolved;
}

export const TieflingTicketIcon: React.FC<{
  src?: string;
  alt?: string;
  className?: string;
}> = ({ src = TIEFLING_TICKET_ICON, alt = 'Tiquet Tiefling', className = 'w-5 h-5 object-contain' }) => {
  const resolvedSrc = useTransparentTicketIcon(src);
  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      draggable={false}
      className={className}
    />
  );
};
