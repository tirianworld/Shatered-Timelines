import React, { useEffect, useState } from 'react';
import { HERO_IDLE_BLINK_MAP } from '../data/combatSpriteFacing';
import type { Hero } from '../types/game';
import { useCleanTrimmedSprite } from '../utils/cutoutAsset';
import { useDynamicEquippedWeaponSpriteState } from '../utils/equippedWeaponSprite';

interface BlinkingHeroSpriteProps {
  /** Raw sprite path (before cutout trimming) used to look up HERO_IDLE_BLINK_MAP */
  rawSrc: string;
  /** Already-trimmed display sprite URL (from useCleanTrimmedSprite) */
  displaySrc: string;
  alt: string;
  className?: string;
  /** Héroe opcional para mantener su arma equipada también en el frame de parpadeo */
  hero?: Hero | null;
}

/**
 * Renders a hero sprite with the exact same organic idle blink cadence as CombatView
 * whenever a matching `*_idle_blink.webp` asset exists in HERO_IDLE_BLINK_MAP.
 * Uses a GPU-predecoded opacity overlay so there is never a flicker or layout shift.
 */
export const BlinkingHeroSprite: React.FC<BlinkingHeroSpriteProps> = ({
  rawSrc,
  displaySrc,
  alt,
  className = '',
  hero,
}) => {
  const rawBlinkUrl = HERO_IDLE_BLINK_MAP[rawSrc] ?? null;
  const blinkWeaponState = useDynamicEquippedWeaponSpriteState(
    rawBlinkUrl ?? '',
    hero?.id ?? '',
    hero
  );
  const effectiveBlinkSource = rawBlinkUrl && blinkWeaponState.isReady ? blinkWeaponState.url : '';
  const trimmedBlinkUrl = useCleanTrimmedSprite(effectiveBlinkSource);
  const [blinkReadyUrl, setBlinkReadyUrl] = useState<string | null>(null);
  const [isBlinking, setIsBlinking] = useState<boolean>(false);

  useEffect(() => {
    if (!effectiveBlinkSource || !trimmedBlinkUrl) {
      setBlinkReadyUrl(null);
      return;
    }
    let alive = true;
    const img = new Image();
    img.decoding = 'async';
    img.src = trimmedBlinkUrl;
    const markReady = () => {
      if (alive) setBlinkReadyUrl(trimmedBlinkUrl);
    };
    if (typeof img.decode === 'function') {
      img.decode().then(markReady).catch(() => {
        if (img.complete && img.naturalWidth > 0) markReady();
      });
    } else if (img.complete && img.naturalWidth > 0) {
      markReady();
    } else {
      img.addEventListener('load', markReady, { once: true });
    }
    return () => {
      alive = false;
      img.removeEventListener('load', markReady);
    };
  }, [effectiveBlinkSource, trimmedBlinkUrl]);

  const canBlink = Boolean(
    rawBlinkUrl &&
      blinkWeaponState.isReady &&
      blinkReadyUrl &&
      blinkReadyUrl === trimmedBlinkUrl
  );

  useEffect(() => {
    if (!canBlink) {
      setIsBlinking(false);
      return;
    }
    let cancelled = false;
    const timers: number[] = [];
    const scheduleTimer = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
      timers.push(id);
    };

    const scheduleNextBlink = () => {
      const waitMs = 2200 + Math.round(Math.random() * 2600);
      scheduleTimer(() => {
        setIsBlinking(true);
        scheduleTimer(() => {
          setIsBlinking(false);
          if (Math.random() < 0.22) {
            scheduleTimer(() => {
              setIsBlinking(true);
              scheduleTimer(() => {
                setIsBlinking(false);
                scheduleNextBlink();
              }, 115);
            }, 110);
          } else {
            scheduleNextBlink();
          }
        }, 125);
      }, waitMs);
    };

    scheduleNextBlink();
    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
      setIsBlinking(false);
    };
  }, [canBlink]);

  // Mover animaciones y drop-shadow al contenedor común para evitar saltos de fase
  // y evitar que el drop-shadow se duplique como "aura oscura" durante el parpadeo.
  const tokens = className.split(/\s+/).filter(Boolean);
  const wrapperTokens = tokens
    .filter((t) => t.startsWith('animate-') || t.startsWith('drop-shadow'))
    .join(' ');
  const imgTokens = tokens
    .filter((t) => !t.startsWith('animate-') && !t.startsWith('drop-shadow'))
    .join(' ');

  if (!canBlink) {
    return (
      <span className={`relative block w-full h-full ${wrapperTokens}`}>
        <img
          src={displaySrc}
          alt={alt}
          referrerPolicy="no-referrer"
          className={imgTokens}
        />
      </span>
    );
  }

  return (
    <span className={`relative block w-full h-full ${wrapperTokens}`}>
      <img
        src={displaySrc}
        alt={alt}
        referrerPolicy="no-referrer"
        className={imgTokens}
      />
      <img
        src={trimmedBlinkUrl}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className={`${imgTokens} absolute inset-0 pointer-events-none`}
        style={{ opacity: isBlinking ? 1 : 0 }}
      />
    </span>
  );
};
