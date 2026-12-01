import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { getCurtainThemeForTab, CurtainMenuTheme } from '../data/curtainThemes';
import { CartoonMenuMedallion, CartoonPelmetHeader } from './CartoonTransitionBadges';

export type CurtainPhase = 'idle' | 'closing' | 'closed' | 'opening';

interface MenuCurtainOverlayProps {
  phase: CurtainPhase;
  targetTab: string;
  transitionKey: number;
}

const COMIC_SPARKLES = [
  { id: 0, dx: -76, dy: -44, yPct: 24, size: 12, delay: 0.0, star: true },
  { id: 1, dx: 82, dy: -36, yPct: 28, size: 9, delay: 0.02, star: false },
  { id: 2, dx: -94, dy: 16, yPct: 40, size: 13, delay: 0.03, star: true },
  { id: 3, dx: 88, dy: 22, yPct: 44, size: 9, delay: 0.01, star: false },
  { id: 4, dx: -68, dy: -20, yPct: 51, size: 14, delay: 0.02, star: true },
  { id: 5, dx: 70, dy: -24, yPct: 54, size: 11, delay: 0.04, star: true },
  { id: 6, dx: -84, dy: 34, yPct: 64, size: 9, delay: 0.03, star: false },
  { id: 7, dx: 90, dy: 30, yPct: 68, size: 12, delay: 0.02, star: true },
  { id: 8, dx: -54, dy: 48, yPct: 78, size: 8, delay: 0.05, star: false },
  { id: 9, dx: 60, dy: 44, yPct: 81, size: 11, delay: 0.04, star: true },
];

const renderCurtainLayers = (
  theme: CurtainMenuTheme,
  phase: Exclude<CurtainPhase, 'idle'>,
  transitionKey: number
) => {
  const isClosingOrClosed = phase === 'closing' || phase === 'closed';

  switch (theme.transitionStyle) {
    case 'curtains':
      return (
        <>
          <motion.div
            key={`curtain-left-${transitionKey}`}
            initial={{ x: '-103%', skewX: 5, scaleX: 1.06 }}
            animate={
              phase === 'closing'
                ? {
                    x: '0%',
                    skewX: [5, -2.5, 1, 0],
                    scaleX: [1.06, 0.965, 1.01, 1],
                    transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] },
                  }
                : phase === 'closed'
                  ? { x: '0%', skewX: 0, scaleX: 1, transition: { duration: 0.14, ease: 'easeOut' } }
                  : {
                      x: ['0%', '2.2%', '-104%'],
                      skewX: [0, 2, -6],
                      scaleX: [1, 0.97, 1.06],
                      transition: { duration: 0.36, times: [0, 0.14, 1], ease: [0.36, 0, 0.2, 1] },
                    }
            }
            style={{ transformOrigin: 'top left', backgroundColor: theme.fallbackFabricColor }}
            className="absolute top-[74px] bottom-0 left-0 w-[52%] z-10 overflow-hidden border-r-[3px] border-[#1c0803] shadow-[6px_0_0_rgba(28,8,3,0.42)]"
          >
            <img
              src={theme.leftArt}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full h-full object-fill pointer-events-none select-none scale-y-[1.06] origin-top"
            />
            <div className="absolute inset-y-0 right-0 w-2 bg-[#1c0803]/22 pointer-events-none" />
          </motion.div>

          <motion.div
            key={`curtain-right-${transitionKey}`}
            initial={{ x: '103%', skewX: -5, scaleX: 1.06 }}
            animate={
              phase === 'closing'
                ? {
                    x: '0%',
                    skewX: [-5, 2.5, -1, 0],
                    scaleX: [1.06, 0.965, 1.01, 1],
                    transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] },
                  }
                : phase === 'closed'
                  ? { x: '0%', skewX: 0, scaleX: 1, transition: { duration: 0.14, ease: 'easeOut' } }
                  : {
                      x: ['0%', '-2.2%', '104%'],
                      skewX: [0, -2, 6],
                      scaleX: [1, 0.97, 1.06],
                      transition: { duration: 0.36, times: [0, 0.14, 1], ease: [0.36, 0, 0.2, 1] },
                    }
            }
            style={{ transformOrigin: 'top right', backgroundColor: theme.fallbackFabricColor }}
            className="absolute top-[74px] bottom-0 right-0 w-[52%] z-10 overflow-hidden border-l-[3px] border-[#1c0803] shadow-[-6px_0_0_rgba(28,8,3,0.42)]"
          >
            <img
              src={theme.rightArt}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className={`w-full h-full object-fill pointer-events-none select-none scale-y-[1.06] origin-top ${theme.mirrorRight ? '-scale-x-100' : ''}`}
            />
            <div className="absolute inset-y-0 left-0 w-2 bg-[#1c0803]/22 pointer-events-none" />
          </motion.div>

          {theme.headerVariant && (
            <motion.div
              key={`pelmet-${transitionKey}`}
              initial={{ y: -112 }}
              animate={{ y: isClosingOrClosed ? [null, 3, 0] : -114 }}
              transition={{ duration: isClosingOrClosed ? 0.25 : 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="absolute top-0 inset-x-0 h-[104px] z-20 overflow-visible pointer-events-none drop-shadow-[0_6px_0_rgba(28,8,3,0.48)]"
            >
              <CartoonPelmetHeader variant={theme.headerVariant} />
            </motion.div>
          )}
        </>
      );

    case 'drop_gate':
      return (
        <motion.div
          key={`drop-${transitionKey}`}
          initial={{ y: '-104%', scaleY: 1.03 }}
          animate={
            phase === 'closing'
              ? {
                  y: '0%',
                  scaleY: [1.03, 0.965, 1.012, 1],
                  transition: { duration: 0.25, ease: [0.32, 0, 0.24, 1] },
                }
              : phase === 'closed'
                ? { y: '0%', scaleY: 1, transition: { duration: 0.14, ease: 'easeOut' } }
                : {
                    y: ['0%', '2.2%', '-106%'],
                    scaleY: [1, 0.98, 1.04],
                    transition: { duration: 0.36, times: [0, 0.15, 1], ease: [0.36, 0, 0.2, 1] },
                  }
          }
          style={{ transformOrigin: 'top center', backgroundColor: theme.fallbackFabricColor }}
          className="absolute inset-0 z-10 overflow-hidden border-b-[4px] border-[#1c0803] shadow-[0_8px_0_rgba(28,8,3,0.48)]"
        >
          <img
            src={theme.leftArt}
            alt=""
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full object-fill pointer-events-none select-none"
          />
          <div className="absolute bottom-0 inset-x-0 h-2.5 bg-[#1c0803]/25 pointer-events-none" />
        </motion.div>
      );

    case 'vault_doors':
      return (
        <div
          style={{ perspective: 980 }}
          className="absolute inset-0 z-10 overflow-hidden pointer-events-none"
        >
          {/* Left 3D hinged cartoon wooden door swinging inward */}
          <motion.div
            key={`door-left-${transitionKey}`}
            initial={{ rotateY: 90 }}
            animate={
              phase === 'closing'
                ? {
                    rotateY: [90, -5, 1.5, 0],
                    transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] },
                  }
                : phase === 'closed'
                  ? { rotateY: 0, transition: { duration: 0.12 } }
                  : {
                      rotateY: [0, -4, 92],
                      transition: { duration: 0.36, times: [0, 0.14, 1], ease: [0.36, 0, 0.2, 1] },
                    }
            }
            style={{
              transformOrigin: 'left center',
              backfaceVisibility: 'hidden',
              backgroundColor: theme.fallbackFabricColor,
            }}
            className="absolute inset-y-0 left-0 w-[50.6%] overflow-hidden border-r-[3px] border-[#1c0803] shadow-[6px_0_0_rgba(28,8,3,0.45)]"
          >
            <img
              src={theme.leftArt}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full h-full object-fill pointer-events-none select-none"
            />
            <div className="absolute inset-y-0 left-0 w-2 bg-[#1c0803]/25 pointer-events-none" />
          </motion.div>

          {/* Right 3D hinged cartoon wooden door swinging inward */}
          <motion.div
            key={`door-right-${transitionKey}`}
            initial={{ rotateY: -90 }}
            animate={
              phase === 'closing'
                ? {
                    rotateY: [-90, 5, -1.5, 0],
                    transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] },
                  }
                : phase === 'closed'
                  ? { rotateY: 0, transition: { duration: 0.12 } }
                  : {
                      rotateY: [0, 4, -92],
                      transition: { duration: 0.36, times: [0, 0.14, 1], ease: [0.36, 0, 0.2, 1] },
                    }
            }
            style={{
              transformOrigin: 'right center',
              backfaceVisibility: 'hidden',
              backgroundColor: theme.fallbackFabricColor,
            }}
            className="absolute inset-y-0 right-0 w-[50.6%] overflow-hidden border-l-[3px] border-[#1c0803] shadow-[-6px_0_0_rgba(28,8,3,0.45)]"
          >
            <img
              src={theme.rightArt}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className={`w-full h-full object-fill pointer-events-none select-none ${theme.mirrorRight ? '-scale-x-100' : ''}`}
            />
            <div className="absolute inset-y-0 right-0 w-2 bg-[#1c0803]/25 pointer-events-none" />
          </motion.div>
        </div>
      );

    case 'diagonal_slash':
      return (
        <>
          <motion.div
            key={`slash-top-${transitionKey}`}
            initial={{ x: '-96%', y: '-36%' }}
            animate={
              phase === 'closing'
                ? {
                    x: ['-96%', '2%', '0%'],
                    y: ['-36%', '1%', '0%'],
                    transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] },
                  }
                : phase === 'closed'
                  ? { x: '0%', y: '0%', transition: { duration: 0.12 } }
                  : {
                      x: ['0%', '-2%', '104%'],
                      y: ['0%', '1%', '-38%'],
                      transition: { duration: 0.35, times: [0, 0.14, 1], ease: [0.36, 0, 0.2, 1] },
                    }
            }
            style={{
              clipPath: 'polygon(0 0, 100% 0, 100% 41%, 0 65%)',
              backgroundColor: theme.fallbackFabricColor,
            }}
            className="absolute inset-0 z-10 overflow-hidden drop-shadow-[0_5px_0_#1c0803]"
          >
            <img
              src={theme.leftArt}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full h-full object-fill pointer-events-none select-none"
            />
          </motion.div>

          <motion.div
            key={`slash-bot-${transitionKey}`}
            initial={{ x: '96%', y: '36%' }}
            animate={
              phase === 'closing'
                ? {
                    x: ['96%', '-2%', '0%'],
                    y: ['36%', '-1%', '0%'],
                    transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] },
                  }
                : phase === 'closed'
                  ? { x: '0%', y: '0%', transition: { duration: 0.12 } }
                  : {
                      x: ['0%', '2%', '-104%'],
                      y: ['0%', '-1%', '38%'],
                      transition: { duration: 0.35, times: [0, 0.14, 1], ease: [0.36, 0, 0.2, 1] },
                    }
            }
            style={{
              clipPath: 'polygon(0 59%, 100% 35%, 100% 100%, 0 100%)',
              backgroundColor: theme.fallbackFabricColor,
            }}
            className="absolute inset-0 z-10 overflow-hidden drop-shadow-[0_-5px_0_#1c0803]"
          >
            <img
              src={theme.rightArt}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full h-full object-fill pointer-events-none select-none"
            />
          </motion.div>
        </>
      );

    case 'scroll_unfurl':
      return (
        <>
          <motion.div
            key={`scroll-top-${transitionKey}`}
            initial={{ clipPath: 'inset(100% 0% 0% 0%)', y: '0%' }}
            animate={
              phase === 'closing'
                ? {
                    clipPath: 'inset(0% 0% 0% 0%)',
                    y: '0%',
                    transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] },
                  }
                : phase === 'closed'
                  ? { clipPath: 'inset(0% 0% 0% 0%)', y: '0%', transition: { duration: 0.12 } }
                  : {
                      clipPath: 'inset(0% 0% 0% 0%)',
                      y: ['0%', '2%', '-104%'],
                      transition: { duration: 0.35, times: [0, 0.15, 1], ease: [0.36, 0, 0.2, 1] },
                    }
            }
            style={{ backgroundColor: theme.fallbackFabricColor }}
            className="absolute top-0 inset-x-0 h-[52%] z-10 overflow-hidden border-b-[3px] border-[#1c0803] shadow-[0_6px_0_rgba(28,8,3,0.42)]"
          >
            <img
              src={theme.leftArt}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full h-[792px] object-fill pointer-events-none select-none"
            />
            <div className="absolute top-0 inset-x-0 h-[16px] bg-[#8C4820] border-b-[2.5px] border-[#1c0803] flex items-center justify-between px-2">
              <div className="absolute inset-x-0 bottom-0 h-[4px] bg-[#633012]" />
              <span className="relative w-3 h-3 rounded-full bg-[#9E8641] border-[2px] border-[#1c0803]" />
              <span className="relative w-3 h-3 rounded-full bg-[#9E8641] border-[2px] border-[#1c0803]" />
            </div>
          </motion.div>

          <motion.div
            key={`scroll-bot-${transitionKey}`}
            initial={{ clipPath: 'inset(0% 0% 100% 0%)', y: '0%' }}
            animate={
              phase === 'closing'
                ? {
                    clipPath: 'inset(0% 0% 0% 0%)',
                    y: '0%',
                    transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] },
                  }
                : phase === 'closed'
                  ? { clipPath: 'inset(0% 0% 0% 0%)', y: '0%', transition: { duration: 0.12 } }
                  : {
                      clipPath: 'inset(0% 0% 0% 0%)',
                      y: ['0%', '-2%', '104%'],
                      transition: { duration: 0.35, times: [0, 0.15, 1], ease: [0.36, 0, 0.2, 1] },
                    }
            }
            style={{ backgroundColor: theme.fallbackFabricColor }}
            className="absolute bottom-0 inset-x-0 h-[52%] z-10 overflow-hidden border-t-[3px] border-[#1c0803] shadow-[0_-6px_0_rgba(28,8,3,0.42)]"
          >
            <img
              src={theme.rightArt}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full h-[792px] -mt-[380px] object-fill pointer-events-none select-none"
            />
            <div className="absolute bottom-0 inset-x-0 h-[16px] bg-[#8C4820] border-t-[2.5px] border-[#1c0803] flex items-center justify-between px-2">
              <div className="absolute inset-x-0 bottom-0 h-[4px] bg-[#633012]" />
              <span className="relative w-3 h-3 rounded-full bg-[#9E8641] border-[2px] border-[#1c0803]" />
              <span className="relative w-3 h-3 rounded-full bg-[#9E8641] border-[2px] border-[#1c0803]" />
            </div>
          </motion.div>
        </>
      );

    case 'quest_seal_scroll':
      return (
        <>
          <motion.div
            key={`quest-parchment-${transitionKey}`}
            initial={{ clipPath: 'inset(0% 0% 96% 0%)' }}
            animate={
              phase === 'closing'
                ? {
                    clipPath: 'inset(0% 0% 0% 0%)',
                    transition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] },
                  }
                : phase === 'closed'
                  ? { clipPath: 'inset(0% 0% 0% 0%)', transition: { duration: 0.1 } }
                  : {
                      clipPath: 'inset(0% 0% 100% 0%)',
                      transition: { duration: 0.38, ease: [0.32, 0.08, 0.22, 1] },
                    }
            }
            style={{ backgroundColor: theme.fallbackFabricColor }}
            className="absolute inset-0 z-10 overflow-hidden"
          >
            <img
              src={theme.leftArt}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full h-full object-fill pointer-events-none select-none scale-[1.01]"
            />

            {/* Top cartoon oak & brass scroll dowel */}
            <div className="absolute top-0 inset-x-0 h-[16px] bg-[#8C4820] border-b-[2.5px] border-[#1c0803] flex items-center justify-between px-2 z-20">
              <div className="absolute inset-x-0 bottom-0 h-[4px] bg-[#633012]" />
              <span className="relative w-3 h-3 rounded-full bg-[#9E8641] border-[2px] border-[#1c0803]" />
              <span className="relative w-3 h-3 rounded-full bg-[#9E8641] border-[2px] border-[#1c0803]" />
            </div>

            {/* Flat cartoon ice-blue wax seal */}
            {(phase === 'closed' || phase === 'opening') && (
              <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
                {phase === 'closed' && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.35 }}
                    animate={{ opacity: [0, 1, 0], scale: [0.35, 0.55, 2.25] }}
                    transition={{ duration: 0.42, times: [0, 0.32, 1], ease: [0.16, 1, 0.3, 1] }}
                    style={{ borderColor: theme.seamColor }}
                    className="absolute w-32 h-32 rounded-full border-[5px]"
                  />
                )}
                <motion.div
                  initial={{ scale: 2.25, rotate: -18, opacity: 0 }}
                  animate={
                    phase === 'closed'
                      ? {
                          scale: [2.25, 0.86, 1.04, 1],
                          rotate: [-18, 4, -1, 0],
                          opacity: [0, 1, 1, 1],
                          transition: { duration: 0.24, times: [0, 0.58, 0.82, 1], ease: [0.22, 1, 0.36, 1] },
                        }
                      : {
                          scale: 0.95,
                          y: -8,
                          opacity: 1,
                          transition: { duration: 0.28, ease: 'easeIn' },
                        }
                  }
                  className="relative w-[132px] h-[132px] flex items-center justify-center drop-shadow-[0_6px_0_rgba(28,8,3,0.45)]"
                >
                  <CartoonMenuMedallion themeId="quest" />
                </motion.div>
              </div>
            )}
          </motion.div>

          {/* Bottom cartoon rolled-parchment cylinder with flat cel shading */}
          <motion.div
            key={`quest-roller-${transitionKey}`}
            initial={{ y: 0, scaleY: 1 }}
            animate={
              phase === 'closing'
                ? {
                    y: 758,
                    scaleY: [1.15, 0.96, 1],
                    transition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] },
                  }
                : phase === 'closed'
                  ? { y: 758, scaleY: 1, transition: { duration: 0.1 } }
                  : {
                      y: -40,
                      scaleY: [1, 1.28, 1.38],
                      transition: { duration: 0.38, ease: [0.32, 0.08, 0.22, 1] },
                    }
            }
            style={{ transformOrigin: 'top center' }}
            className="absolute top-0 inset-x-0 h-[34px] z-30 pointer-events-none flex items-center"
          >
            <div className="relative w-full h-full flex items-center">
              <div className="w-4 h-[22px] rounded-l-full bg-[#8C4820] border-[2.5px] border-[#1c0803] flex items-center justify-center shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-[#9E8641] border border-[#1c0803]" />
              </div>
              <div className="flex-1 h-full bg-[#F2DFB4] border-y-[3px] border-[#1c0803] shadow-[0_6px_0_rgba(28,8,3,0.42)] relative overflow-hidden">
                <div className="absolute inset-x-0 top-[4px] h-[4px] bg-[#FFF8E6]" />
                <div className="absolute inset-x-0 bottom-0 h-[9px] bg-[#CCA364]" />
              </div>
              <div className="w-4 h-[22px] rounded-r-full bg-[#8C4820] border-[2.5px] border-[#1c0803] flex items-center justify-center shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-[#9E8641] border border-[#1c0803]" />
              </div>
            </div>
          </motion.div>
        </>
      );

    case 'clamp_shutters':
      return (
        <>
          <motion.div
            key={`clamp-top-${transitionKey}`}
            initial={{ y: '-104%' }}
            animate={
              phase === 'closing'
                ? {
                    y: ['-104%', '2.5%', '0%'],
                    transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] },
                  }
                : phase === 'closed'
                  ? { y: '0%', transition: { duration: 0.12 } }
                  : {
                      y: ['0%', '2%', '-105%'],
                      transition: { duration: 0.35, times: [0, 0.15, 1], ease: [0.36, 0, 0.2, 1] },
                    }
            }
            style={{ backgroundColor: theme.fallbackFabricColor }}
            className="absolute top-0 inset-x-0 h-[52%] z-10 overflow-hidden border-b-[3px] border-[#1c0803] shadow-[0_6px_0_rgba(28,8,3,0.45)]"
          >
            <img
              src={theme.leftArt}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              style={{ transformOrigin: 'center center' }}
              className="w-full h-[792px] object-fill pointer-events-none select-none scale-x-[1.045] scale-y-[1.035]"
            />
            <div className="absolute bottom-0 inset-x-0 h-[10px] bg-[#9E8641] border-t-[2.5px] border-[#1c0803]">
              <div className="absolute inset-x-0 bottom-0 h-[3px] bg-[#73602A]" />
            </div>
          </motion.div>

          <motion.div
            key={`clamp-bot-${transitionKey}`}
            initial={{ y: '104%' }}
            animate={
              phase === 'closing'
                ? {
                    y: ['104%', '-2.5%', '0%'],
                    transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] },
                  }
                : phase === 'closed'
                  ? { y: '0%', transition: { duration: 0.12 } }
                  : {
                      y: ['0%', '-2%', '105%'],
                      transition: { duration: 0.35, times: [0, 0.15, 1], ease: [0.36, 0, 0.2, 1] },
                    }
            }
            style={{ backgroundColor: theme.fallbackFabricColor }}
            className="absolute bottom-0 inset-x-0 h-[52%] z-10 overflow-hidden border-t-[3px] border-[#1c0803] shadow-[0_-6px_0_rgba(28,8,3,0.45)]"
          >
            <img
              src={theme.rightArt}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              style={{ transformOrigin: 'center center' }}
              className="w-full h-[792px] -mt-[380px] object-fill pointer-events-none select-none scale-x-[1.045] scale-y-[1.035]"
            />
            <div className="absolute top-0 inset-x-0 h-[10px] bg-[#9E8641] border-b-[2.5px] border-[#1c0803]">
              <div className="absolute inset-x-0 bottom-0 h-[3px] bg-[#73602A]" />
            </div>
          </motion.div>
        </>
      );

    case 'mechanical_vault':
      return (
        <>
          {/* Upper mechanical door half + top semicircle of central lock */}
          <motion.div
            key={`mech-top-${transitionKey}`}
            initial={{ y: '-103%' }}
            animate={
              phase === 'closing'
                ? {
                    y: ['-103%', '1.5%', '0%'],
                    transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] },
                  }
                : phase === 'closed'
                  ? { y: '0%', transition: { duration: 0.1 } }
                  : {
                      y: ['0%', '1.8%', '-105%'],
                      transition: { duration: 0.38, times: [0, 0.14, 1], ease: [0.36, 0, 0.2, 1] },
                    }
            }
            style={{ backgroundColor: theme.fallbackFabricColor }}
            className="absolute top-0 inset-x-0 h-1/2 z-10 overflow-hidden border-b-[3px] border-[#1c0803] shadow-[0_6px_0_rgba(28,8,3,0.48)]"
          >
            <img
              src={theme.leftArt}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full h-[200%] object-fill pointer-events-none select-none"
            />
            <div className="absolute bottom-0 inset-x-0 h-[5px] bg-[#64748B]/75 border-t border-[#1c0803]/70 pointer-events-none" />

            {/* Top half of the lock attached to the upper door (hidden cleanly while unified lock spins in 'closed') */}
            <div
              style={{ opacity: phase === 'closed' ? 0 : 1 }}
              className="absolute left-1/2 bottom-0 -translate-x-1/2 translate-y-1/2 w-[124px] h-[124px] pointer-events-none"
            >
              <CartoonMenuMedallion themeId="heroes" />
            </div>
          </motion.div>

          {/* Lower mechanical door half + bottom semicircle of central lock */}
          <motion.div
            key={`mech-bot-${transitionKey}`}
            initial={{ y: '103%' }}
            animate={
              phase === 'closing'
                ? {
                    y: ['103%', '-1.5%', '0%'],
                    transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] },
                  }
                : phase === 'closed'
                  ? { y: '0%', transition: { duration: 0.1 } }
                  : {
                      y: ['0%', '-1.8%', '105%'],
                      transition: { duration: 0.38, times: [0, 0.14, 1], ease: [0.36, 0, 0.2, 1] },
                    }
            }
            style={{ backgroundColor: theme.fallbackFabricColor }}
            className="absolute bottom-0 inset-x-0 h-1/2 z-10 overflow-hidden border-t-[3px] border-[#1c0803] shadow-[0_-6px_0_rgba(28,8,3,0.48)]"
          >
            <img
              src={theme.rightArt}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full h-[200%] -translate-y-1/2 object-fill pointer-events-none select-none"
            />
            <div className="absolute top-0 inset-x-0 h-[5px] bg-[#334155]/80 border-b border-[#1c0803]/70 pointer-events-none" />

            {/* Bottom half of the lock attached to the lower door (hidden cleanly while unified lock spins in 'closed') */}
            <div
              style={{ opacity: phase === 'closed' ? 0 : 1 }}
              className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 w-[124px] h-[124px] pointer-events-none"
            >
              <CartoonMenuMedallion themeId="heroes" />
            </div>
          </motion.div>

          {/* Unified central rotating mechanical lock dial + retracting locking bolts during 'closed' */}
          {phase === 'closed' && (
            <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
              {/* Expanding blue-gold unlock shockwave ring */}
              <motion.div
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: [0, 1, 0], scale: [0.5, 1.05, 1.85] }}
                transition={{ duration: 0.44, delay: 0.08, times: [0, 0.35, 1], ease: [0.16, 1, 0.3, 1] }}
                style={{ borderColor: theme.seamColor }}
                className="absolute w-[132px] h-[132px] rounded-full border-[4px]"
              />

              {/* 4 cardinal steel locking bolts retracting inward as lock rotates */}
              {[
                { key: 'n', x: 0, y: -62, rot: 0 },
                { key: 'e', x: 62, y: 0, rot: 90 },
                { key: 's', x: 0, y: 62, rot: 180 },
                { key: 'w', x: -62, y: 0, rot: 270 },
              ].map((bolt) => (
                <motion.div
                  key={bolt.key}
                  initial={{ x: bolt.x, y: bolt.y, opacity: 1 }}
                  animate={{ x: bolt.x * 0.52, y: bolt.y * 0.52, opacity: [1, 1, 0] }}
                  transition={{ duration: 0.34, delay: 0.1, times: [0, 0.72, 1], ease: [0.22, 1, 0.36, 1] }}
                  style={{ rotate: bolt.rot }}
                  className="absolute w-3.5 h-5 rounded-sm bg-[#94A3B8] border-[2.5px] border-[#1c0803]"
                />
              ))}

              {/* Rotating lock wheel with M + Sword crest */}
              <motion.div
                initial={{ rotate: 0, scale: 1 }}
                animate={{
                  rotate: [0, -18, 195, 376, 360],
                  scale: [1, 1.04, 1.06, 1.02, 1],
                }}
                transition={{
                  duration: 0.4,
                  delay: 0.03,
                  times: [0, 0.15, 0.56, 0.86, 1],
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="relative w-[124px] h-[124px] drop-shadow-[0_4px_0_rgba(28,8,3,0.45)]"
              >
                <CartoonMenuMedallion themeId="heroes" />
              </motion.div>
            </div>
          )}
        </>
      );

    case 'astral_iris': {
      const quadrants = [
        {
          key: 'tl',
          pos: 'top-0 left-0',
          imgPos: 'top-0 left-0',
          ix: '-105%',
          iy: '-105%',
          ir: -18,
          ox: '-110%',
          oy: '-110%',
          or: 20,
          origin: 'bottom right',
        },
        {
          key: 'tr',
          pos: 'top-0 right-0',
          imgPos: 'top-0 right-0',
          ix: '105%',
          iy: '-105%',
          ir: 18,
          ox: '110%',
          oy: '-110%',
          or: -20,
          origin: 'bottom left',
        },
        {
          key: 'bl',
          pos: 'bottom-0 left-0',
          imgPos: 'bottom-0 left-0',
          ix: '-105%',
          iy: '105%',
          ir: 18,
          ox: '-110%',
          oy: '110%',
          or: -20,
          origin: 'top right',
        },
        {
          key: 'br',
          pos: 'bottom-0 right-0',
          imgPos: 'bottom-0 right-0',
          ix: '105%',
          iy: '105%',
          ir: -18,
          ox: '110%',
          oy: '110%',
          or: 20,
          origin: 'top left',
        },
      ];
      return (
        <>
          {quadrants.map((q) => (
            <motion.div
              key={`astral-${q.key}-${transitionKey}`}
              initial={{ x: q.ix, y: q.iy, rotate: q.ir, scale: 1.08 }}
              animate={
                phase === 'closing'
                  ? {
                      x: '0%',
                      y: '0%',
                      rotate: 0,
                      scale: [1.08, 0.98, 1],
                      transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] },
                    }
                  : phase === 'closed'
                    ? { x: '0%', y: '0%', rotate: 0, scale: 1, transition: { duration: 0.12 } }
                    : {
                        x: ['0%', '0%', q.ox],
                        y: ['0%', '0%', q.oy],
                        rotate: [0, -6, q.or],
                        scale: [1, 1.04, 1.12],
                        transition: { duration: 0.36, times: [0, 0.15, 1], ease: [0.36, 0, 0.2, 1] },
                      }
              }
              style={{ transformOrigin: q.origin, backgroundColor: theme.fallbackFabricColor }}
              className={`absolute ${q.pos} w-[52%] h-[52%] z-10 overflow-hidden border-[2px] border-[#1c0803] shadow-[4px_4px_0_rgba(28,8,3,0.42)]`}
            >
              <img
                src={theme.leftArt}
                alt=""
                referrerPolicy="no-referrer"
                draggable={false}
                className={`absolute ${q.imgPos} w-[407px] h-[792px] max-w-none object-fill pointer-events-none select-none`}
              />
            </motion.div>
          ))}
        </>
      );
    }

    case 'guild_banner_fan': {
      // Transición única del Salón de Aventureros (Amigos / Jugadores / Top):
      // 6 estandartes heráldicos caen en cascada con puntas de gallardete y un sello estelar dorado gira en el centro;
      // al abrirse, los estandartes pares suben y los impares bajan en abanico alterno.
      const ribbons = [0, 1, 2, 3, 4, 5];
      return (
        <>
          <div className="absolute inset-0 z-10 flex pointer-events-none overflow-hidden">
            {ribbons.map((idx) => {
              const isSapphire = idx % 2 === 0;
              const delayClose = idx * 0.022;
              const exitY = isSapphire ? '-112%' : '112%';
              return (
                <motion.div
                  key={`social-ribbon-${idx}-${transitionKey}`}
                  initial={{ y: '-112%', scaleY: 1.06 }}
                  animate={
                    phase === 'closing'
                      ? {
                          y: '0%',
                          scaleY: [1.06, 0.97, 1],
                          transition: {
                            duration: 0.24,
                            delay: delayClose,
                            ease: [0.22, 1, 0.36, 1],
                          },
                        }
                      : phase === 'closed'
                        ? { y: '0%', scaleY: 1, transition: { duration: 0.1 } }
                        : {
                            y: ['0%', isSapphire ? '3%' : '-3%', exitY],
                            scaleY: [1, 0.98, 1.06],
                            transition: {
                              duration: 0.36,
                              delay: (5 - idx) * 0.018,
                              times: [0, 0.14, 1],
                              ease: [0.36, 0, 0.2, 1],
                            },
                          }
                  }
                  style={{
                    background: isSapphire
                      ? 'linear-gradient(180deg, #172554 0%, #1e40af 52%, #1d4ed8 84%, #1e3a8a 100%)'
                      : 'linear-gradient(180deg, #451a03 0%, #92400e 52%, #b45309 84%, #78350f 100%)',
                  }}
                  className="relative flex-1 h-full border-x-[2px] border-[#1c0803] shadow-[inset_0_0_0_2px_rgba(250,204,21,0.45)] overflow-hidden"
                >
                  {/* Franja heráldica central dorada */}
                  <div
                    className={`absolute inset-y-0 left-1/2 -translate-x-1/2 w-[10px] ${
                      isSapphire ? 'bg-[#E5A93B]/75' : 'bg-[#FDE68A]/55'
                    } border-x border-[#1c0803]/70`}
                  />
                  {/* Rombo ornamental */}
                  <div className="absolute top-[22%] left-1/2 -translate-x-1/2 w-5 h-5 rotate-45 border-2 border-[#1c0803] bg-[#FACC15] shadow-[0_2px_0_#1c0803]" />
                  <div className="absolute bottom-[22%] left-1/2 -translate-x-1/2 w-4 h-4 rotate-45 border-2 border-[#1c0803] bg-[#FDE68A]" />
                  {/* Remate inferior en fleco dorado */}
                  <div className="absolute bottom-0 inset-x-0 h-4 bg-gradient-to-b from-[#E5A93B] to-[#92400e] border-t-2 border-[#1c0803]" />
                </motion.div>
              );
            })}
          </div>

          {/* Sello estelar giratorio de la Rosa de los Vientos en el centro */}
          <motion.div
            key={`social-crest-${transitionKey}`}
            initial={{ scale: 0.2, rotate: -90, opacity: 0 }}
            animate={
              phase === 'closing'
                ? {
                    scale: [0.2, 1.14, 1],
                    rotate: 0,
                    opacity: 1,
                    transition: { duration: 0.26, delay: 0.06, ease: [0.22, 1, 0.36, 1] },
                  }
                : phase === 'closed'
                  ? {
                      scale: [1, 1.05, 1],
                      rotate: 22,
                      opacity: 1,
                      transition: { duration: 0.22, ease: 'easeInOut' },
                    }
                  : {
                      scale: [1, 1.22, 0.1],
                      rotate: 135,
                      opacity: [1, 1, 0],
                      transition: { duration: 0.32, ease: [0.36, 0, 0.2, 1] },
                    }
            }
            className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none"
          >
            <div className="relative w-28 h-28 rounded-full border-[4px] border-[#1c0803] bg-gradient-to-b from-[#fef08a] via-[#E5A93B] to-[#92400e] shadow-[0_8px_0_rgba(28,8,3,0.55),inset_0_3px_0_#fffbeb] flex items-center justify-center">
              <div className="w-[86px] h-[86px] rounded-full border-[3px] border-[#1c0803] bg-gradient-to-b from-[#1e3a8a] to-[#0f172a] flex items-center justify-center">
                <svg viewBox="0 0 64 64" className="w-16 h-16 drop-shadow-[0_2px_0_#1c0803]" aria-hidden="true">
                  <polygon
                    points="32,4 39,25 60,32 39,39 32,60 25,39 4,32 25,25"
                    fill="#FACC15"
                    stroke="#1c0803"
                    strokeWidth="2.6"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points="32,14 36,28 50,32 36,36 32,50 28,36 14,32 28,28"
                    fill="#FEF9C3"
                    stroke="#1c0803"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                  <circle cx="32" cy="32" r="5.5" fill="#38BDF8" stroke="#1c0803" strokeWidth="2.2" />
                </svg>
              </div>
            </div>
          </motion.div>
        </>
      );
    }
  }
};

const renderSeamFlash = (theme: CurtainMenuTheme) => {
  switch (theme.transitionStyle) {
    case 'diagonal_slash':
      return (
        <motion.div
          initial={{ opacity: 1, scaleX: 0.2 }}
          animate={{ opacity: 0, scaleX: 1.2 }}
          transition={{ duration: 0.32, ease: 'easeOut' }}
          style={{ backgroundColor: theme.seamColor }}
          className="absolute inset-x-[-20%] top-[47%] h-[7px] -rotate-[13deg] rounded-full border-2 border-[#1c0803]"
        />
      );
    case 'drop_gate':
      return (
        <motion.div
          initial={{ opacity: 1, scaleX: 0.45 }}
          animate={{ opacity: 0, scaleX: 1.08 }}
          transition={{ duration: 0.32, ease: 'easeOut' }}
          style={{ backgroundColor: theme.seamColor }}
          className="absolute bottom-3 inset-x-4 h-[7px] rounded-full border-2 border-[#1c0803]"
        />
      );
    case 'quest_seal_scroll':
    case 'mechanical_vault':
      return null;
    case 'clamp_shutters':
    case 'scroll_unfurl':
      return (
        <motion.div
          initial={{ opacity: 1, scaleX: 0.45 }}
          animate={{ opacity: 0, scaleX: 1.05 }}
          transition={{ duration: 0.32, ease: 'easeOut' }}
          style={{ backgroundColor: theme.seamColor }}
          className="absolute top-1/2 -translate-y-1/2 inset-x-4 h-[7px] rounded-full border-2 border-[#1c0803]"
        />
      );
    case 'astral_iris':
    case 'guild_banner_fan':
      return (
        <motion.div
          initial={{ opacity: 1, scale: 0.25 }}
          animate={{ opacity: 0, scale: 2.2 }}
          transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          style={{ borderColor: theme.seamColor }}
          className="absolute w-36 h-36 rounded-full border-[5px]"
        />
      );
    case 'vault_doors':
      return (
        <motion.div
          initial={{ opacity: 1, scaleY: 0.55 }}
          animate={{ opacity: 0, scaleY: 1.05 }}
          transition={{ duration: 0.34, ease: 'easeOut' }}
          style={{ backgroundColor: theme.seamColor }}
          className="absolute top-4 bottom-4 left-1/2 -translate-x-1/2 w-[7px] rounded-full border-2 border-[#1c0803]"
        />
      );
    default:
      return (
        <motion.div
          initial={{ opacity: 1, scaleY: 0.55 }}
          animate={{ opacity: 0, scaleY: 1.05 }}
          transition={{ duration: 0.34, ease: 'easeOut' }}
          style={{ backgroundColor: theme.seamColor }}
          className="absolute top-[96px] bottom-4 left-1/2 -translate-x-1/2 w-[7px] rounded-full border-2 border-[#1c0803]"
        />
      );
  }
};

export const MenuCurtainOverlay: React.FC<MenuCurtainOverlayProps> = ({
  phase,
  targetTab,
  transitionKey,
}) => {
  const shouldReduceMotion = useReducedMotion();

  if (phase === 'idle') return null;

  const theme = getCurtainThemeForTab(targetTab);

  if (shouldReduceMotion) {
    const visible = phase === 'closing' || phase === 'closed';
    return (
      <div
        data-curtain-overlay="true"
        aria-hidden="true"
        className="absolute inset-0 z-[200] pointer-events-auto select-none flex items-center justify-center"
      >
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: visible ? 1 : 0 }}
          transition={{ duration: 0.14 }}
          style={{ backgroundColor: theme.fallbackFabricColor }}
          className="absolute inset-0"
        />
        {phase === 'closed' && (theme.transitionStyle === 'quest_seal_scroll' || theme.transitionStyle === 'mechanical_vault') && (
          <div className="relative z-10 w-24 h-24 drop-shadow-[0_6px_0_#160702]">
            <CartoonMenuMedallion themeId={theme.id} />
          </div>
        )}
      </div>
    );
  }

  const isClosingOrClosed = phase === 'closing' || phase === 'closed';

  return (
    <div
      data-curtain-overlay="true"
      aria-hidden="true"
      className="absolute inset-0 z-[200] overflow-hidden select-none pointer-events-auto"
    >
      {/* Flat cartoon dark scrim behind transition layers */}
      <motion.div
        key={`scrim-${transitionKey}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: isClosingOrClosed ? 0.72 : 0 }}
        transition={{
          duration: phase === 'closing' ? 0.24 : 0.34,
          ease: 'easeOut',
        }}
        className="absolute inset-0 bg-[#140703]"
      />

      {/* Per-Menu Physical Cartoon Transition Layers */}
      {renderCurtainLayers(theme, phase, transitionKey)}

      {/* Flat Cartoon Impact Flash, Comic Sparkles & Cel-Shaded Medallion */}
      <AnimatePresence>
        {(phase === 'closed' || phase === 'opening') && (
          <motion.div
            key={`center-fx-${transitionKey}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-30 pointer-events-none flex items-center justify-center"
          >
            {phase === 'closed' && renderSeamFlash(theme)}

            {COMIC_SPARKLES.map((sparkle, index) => {
              const color = theme.moteColors[index % theme.moteColors.length];
              const questImpactDelay =
                theme.transitionStyle === 'quest_seal_scroll' && phase === 'closed' ? 0.13 : 0;
              return (
                <motion.div
                  key={`${phase}-${sparkle.id}`}
                  initial={{ x: 0, y: 0, scale: 0.4, opacity: 0 }}
                  animate={{
                    x: phase === 'opening' ? sparkle.dx * 1.35 : sparkle.dx,
                    y: sparkle.dy,
                    scale: [0.4, 1.15, 0.25],
                    opacity: [1, 1, 0],
                  }}
                  transition={{
                    duration: 0.44,
                    delay: sparkle.delay + questImpactDelay,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  style={{
                    top: `${sparkle.yPct}%`,
                    left: '50%',
                    width: sparkle.size,
                    height: sparkle.size,
                  }}
                  className="absolute -translate-x-1/2"
                >
                  {sparkle.star ? (
                    <svg viewBox="0 0 24 24" className="w-full h-full block">
                      <polygon
                        points="12,1 15,9 23,12 15,15 12,23 9,15 1,12 9,9"
                        fill={color}
                        stroke="#1C0B04"
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    <div
                      style={{ backgroundColor: color }}
                      className="w-full h-full rounded-full border-2 border-[#1C0B04]"
                    />
                  )}
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
