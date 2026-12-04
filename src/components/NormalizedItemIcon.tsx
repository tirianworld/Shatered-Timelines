import React, { useEffect, useState } from 'react';
import { BookOpen, Shirt, Sparkles, Package, Bone, Shield } from 'lucide-react';
import { ITEM_TRIM_BOUNDS, ItemTrimMetric } from '../data/itemTrimBounds';
import { useModularDishUrl } from '../utils/modularDishCompositor';
import { usePotionSpriteUrl } from '../utils/potionSpriteCompositor';
import { useCocktailSpriteUrl } from '../utils/cocktailSpriteCompositor';

const runtimeBoundsCache = new Map<string, ItemTrimMetric>();

function measureImageTrimBounds(img: HTMLImageElement): ItemTrimMetric | null {
  try {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (!w || !h) return null;

    // Escalamos a máx 256px para medir al instante sin coste de memoria
    const sampleScale = Math.min(1, 256 / Math.max(w, h));
    const sw = Math.max(1, Math.round(w * sampleScale));
    const sh = Math.max(1, Math.round(h * sampleScale));

    const canvas = document.createElement('canvas');
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    ctx.drawImage(img, 0, 0, sw, sh);
    const { data } = ctx.getImageData(0, 0, sw, sh);

    let minX = sw;
    let minY = sh;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < sh; y++) {
      const rowOffset = y * sw * 4;
      for (let x = 0; x < sw; x++) {
        if (data[rowOffset + x * 4 + 3] > 20) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX < minX || maxY < minY) {
      return { widthPct: 100, heightPct: 100, offsetXPct: 0, offsetYPct: 0 };
    }

    const dw = maxX - minX + 1;
    const dh = maxY - minY + 1;
    const maxDim = Math.max(dw, dh);

    const cx = (minX + maxX) / (2 * sw);
    const cy = (minY + maxY) / (2 * sh);

    return {
      widthPct: Number(((sw / maxDim) * 100).toFixed(2)),
      heightPct: Number(((sh / maxDim) * 100).toFixed(2)),
      offsetXPct: Number(((0.5 - cx) * 100).toFixed(2)),
      offsetYPct: Number(((0.5 - cy) * 100).toFixed(2)),
    };
  } catch {
    return null;
  }
}

interface NormalizedItemIconProps {
  src: string;
  alt: string;
  /** Clases de tamaño del cuadro contenedor (ej: "w-[32px] h-[32px] sm:w-[36px] sm:h-[36px]") */
  boxClassName?: string;
  /** Clases adicionales para la imagen (drop-shadow, hover scale, etc.) */
  imgClassName?: string;
  draggable?: boolean;
}

export const NormalizedItemIcon: React.FC<NormalizedItemIconProps> = ({
  src,
  alt,
  boxClassName = 'w-9 h-9',
  imgClassName = '',
  draggable = false,
}) => {
  const modularSrc = useModularDishUrl(src);
  const potionSrc = usePotionSpriteUrl(modularSrc);
  const resolvedSrc = useCocktailSpriteUrl(potionSrc);
  const boundsKey = resolvedSrc.startsWith('data:') ? src : resolvedSrc;
  const staticMetric = ITEM_TRIM_BOUNDS[boundsKey] ?? runtimeBoundsCache.get(boundsKey) ?? null;
  const [metric, setMetric] = useState<ItemTrimMetric | null>(staticMetric);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setMetric(ITEM_TRIM_BOUNDS[boundsKey] ?? runtimeBoundsCache.get(boundsKey) ?? null);
    setErrored(false);
  }, [boundsKey]);

  const renderFallback = () => {
    const low = src.toLowerCase();
    const cls = 'w-[68%] h-[68%] text-[#fde68a]';
    if (low.includes('skinmat_libro')) return <BookOpen className={cls} />;
    if (low.includes('skinmat_arapos')) return <Shirt className={cls} />;
    if (low.includes('skinmat_polvo_hadas')) return <Sparkles className={cls} />;
    if (low.includes('skinmat_paquetes')) return <Package className={cls} />;
    if (low.includes('skinmat_colmillo') || low.includes('skinmat_huesos')) return <Bone className={cls} />;
    if (low.includes('skinmat_talisman')) return <Shield className={cls} />;
    return <Package className={cls} />;
  };

  return (
    <span className={`relative inline-flex items-center justify-center shrink-0 pointer-events-none ${boxClassName}`}>
      {errored ? (
        renderFallback()
      ) : (
        <img
          src={resolvedSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          draggable={draggable}
          onError={() => setErrored(true)}
          onLoad={(e) => {
            if ((src.includes('#potion=') || src.includes('#cocktail=')) && !resolvedSrc.startsWith('data:')) return;
            if (ITEM_TRIM_BOUNDS[boundsKey] || runtimeBoundsCache.has(boundsKey)) return;
            const measured = measureImageTrimBounds(e.currentTarget);
            if (measured) {
              runtimeBoundsCache.set(boundsKey, measured);
              setMetric(measured);
            }
          }}
          style={
            metric
              ? {
                  left: '50%',
                  top: '50%',
                  width: `${metric.widthPct}%`,
                  height: `${metric.heightPct}%`,
                  maxWidth: 'none',
                  maxHeight: 'none',
                  transform: `translate(calc(-50% + ${metric.offsetXPct}%), calc(-50% + ${metric.offsetYPct}%))`,
                }
              : undefined
          }
          className={`pointer-events-none select-none ${
            metric ? 'absolute object-fill' : 'w-full h-full object-contain'
          } ${imgClassName}`}
        />
      )}
    </span>
  );
};
