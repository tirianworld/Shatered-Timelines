import React, { useEffect, useState } from 'react';
import { useModularDishUrl } from '../utils/modularDishCompositor';
import { usePotionSpriteUrl } from '../utils/potionSpriteCompositor';
import { useCocktailSpriteUrl } from '../utils/cocktailSpriteCompositor';
import { normalizeKitchenAssetPath } from '../data/cookingData';
import { removeAssetBackground } from '../utils/cutoutAsset';

interface DishIconProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string;
  alt: string;
}

export const DishIcon: React.FC<DishIconProps> = ({
  src,
  alt,
  referrerPolicy = 'no-referrer',
  ...imgProps
}) => {
  const normalized = normalizeKitchenAssetPath(src);
  const modularSrc = useModularDishUrl(normalized);
  const potionSrc = usePotionSpriteUrl(modularSrc);
  const resolvedSrc = useCocktailSpriteUrl(potionSrc);
  const needsWhiteCutout =
    !resolvedSrc.startsWith('data:') &&
    !resolvedSrc.startsWith('modular:') &&
    !src.includes('#potion=') &&
    !src.includes('#cocktail=') &&
    /\.jpe?g(\?|$)/i.test(resolvedSrc);

  const [cutoutSrc, setCutoutSrc] = useState<string>(resolvedSrc);

  useEffect(() => {
    setCutoutSrc(resolvedSrc);
    if (!needsWhiteCutout) {
      return;
    }
    let active = true;
    removeAssetBackground(resolvedSrc, 'white-bg').then((out) => {
      if (active) setCutoutSrc(out);
    });
    return () => {
      active = false;
    };
  }, [resolvedSrc, needsWhiteCutout]);

  return (
    <img
      src={needsWhiteCutout ? cutoutSrc : resolvedSrc}
      alt={alt}
      referrerPolicy={referrerPolicy}
      {...imgProps}
    />
  );
};
