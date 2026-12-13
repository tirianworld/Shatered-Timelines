import React from 'react';
import { preloadIceCrestSprite, useIceCrestSprite } from '../utils/recolorSprite';

const QUEST_SEAL_LOGO_PATH = '/assets/aistudio/logo_cdd_2381f29a.webp';
const HEROES_LOCK_LOGO_PATH = '/assets/aistudio/LOGO_MOONHAVEN_b955d1a3.webp';
void preloadIceCrestSprite(QUEST_SEAL_LOGO_PATH);

/**
 * Illustrated 2D cartoon pelmet beams matching the exact craftsmanship, wood-grain swirls,
 * carved Nordic runes, beveled olive-gold brass plates, and crisp ink outlines of the Shop doors.
 */
export const CartoonPelmetHeader: React.FC<{ variant: 'santuario' | 'order' }> = ({ variant }) => {
  const isOrder = variant === 'order';
  const fabricMain = isOrder ? '#522284' : '#9E1D24';
  const fabricLight = isOrder ? '#6E36A8' : '#C22B33';
  const fabricShadow = isOrder ? '#341257' : '#6E1015';
  const trimMain = '#D4A843';
  const trimShadow = '#8F6B20';

  return (
    <svg
      viewBox="0 0 408 104"
      preserveAspectRatio="none"
      className="w-full h-full block pointer-events-none select-none"
      aria-hidden="true"
    >
      {/* Rich oak crossbeam with plank bevels & cartoon wood-grain swirls */}
      <rect x="0" y="0" width="408" height="58" fill="#85421D" />
      <rect x="0" y="0" width="408" height="9" fill="#9E5327" />
      <rect x="0" y="42" width="408" height="16" fill="#5E2B10" />
      {/* Wood grain swirls matching transition_shop_door_v3 */}
      <g stroke="#421C08" strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.85">
        <path d="M 46 16 Q 76 11 108 16 Q 134 20 162 15" />
        <path d="M 54 25 Q 84 30 118 24 Q 144 20 168 25" />
        <path d="M 88 20 C 98 16 110 17 112 21 C 110 25 98 25 92 21" />
        <path d="M 240 16 Q 272 11 304 16 Q 332 21 360 15" />
        <path d="M 244 26 Q 276 31 312 24 Q 338 20 362 25" />
        <path d="M 284 20 C 294 16 306 17 308 21 C 306 25 294 25 288 21" />
      </g>
      {/* Subtle carved rune notches on beam */}
      <g stroke="#B87338" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.72">
        <path d="M 122 33 L 122 41 M 122 34 L 127 37 M 122 38 L 127 40" />
        <path d="M 142 33 L 146 37 L 142 41 M 146 33 L 142 37 L 146 41" />
        <path d="M 262 33 L 262 41 M 262 34 L 267 37" />
        <path d="M 280 33 L 280 41 M 280 35 L 285 33 M 280 38 L 285 40" />
      </g>
      <line x1="0" y1="58" x2="408" y2="58" stroke="#1C0B04" strokeWidth="3.2" />

      {/* Left & Right Beveled Brass Corner Brackets with Rivets */}
      {[4, 364].map((bx, idx) => (
        <g key={idx}>
          <rect x={bx} y="4" width="40" height="50" rx="4" fill="#9B8340" stroke="#1C0B04" strokeWidth="2.8" />
          <rect x={bx + 3} y="7" width="34" height="5" fill="#BDA458" opacity="0.6" />
          <rect x={bx + 2} y="41" width="36" height="11" rx="2" fill="#6E5B27" />
          <circle cx={bx + 11} cy="15" r="3.2" fill="#6E5B27" stroke="#1C0B04" strokeWidth="1.8" />
          <circle cx={bx + 29} cy="15" r="3.2" fill="#6E5B27" stroke="#1C0B04" strokeWidth="1.8" />
          <circle cx={bx + 11} cy="43" r="3.2" fill="#6E5B27" stroke="#1C0B04" strokeWidth="1.8" />
          <circle cx={bx + 29} cy="43" r="3.2" fill="#6E5B27" stroke="#1C0B04" strokeWidth="1.8" />
        </g>
      ))}

      {/* Center Ornate Brass Lockplate & Gem */}
      <g>
        <rect x="172" y="7" width="64" height="44" rx="5" fill="#9B8340" stroke="#1C0B04" strokeWidth="2.8" />
        <rect x="176" y="11" width="56" height="36" rx="3" fill="none" stroke="#6E5B27" strokeWidth="1.6" />
        <rect x="174" y="38" width="60" height="11" rx="2" fill="#6E5B27" />
        <circle cx="181" cy="15" r="2.3" fill="#6E5B27" stroke="#1C0B04" strokeWidth="1.5" />
        <circle cx="227" cy="15" r="2.3" fill="#6E5B27" stroke="#1C0B04" strokeWidth="1.5" />
        <circle cx="181" cy="43" r="2.3" fill="#6E5B27" stroke="#1C0B04" strokeWidth="1.5" />
        <circle cx="227" cy="43" r="2.3" fill="#6E5B27" stroke="#1C0B04" strokeWidth="1.5" />
        <circle cx="204" cy="27" r="9.5" fill="#6E5B27" stroke="#1C0B04" strokeWidth="2.2" />
        <circle cx="204" cy="27" r="7" fill={isOrder ? '#38BDF8' : '#18B86A'} stroke="#1C0B04" strokeWidth="2" />
        <circle cx="201.5" cy="24.5" r="2" fill="#FFFFFF" />
      </g>

      {/* Rich Pleated Cartoon Scalloped Valance with Braided Gold Trim & Tassels */}
      {[0, 68, 136, 204, 272, 340].map((x, idx) => (
        <g key={idx}>
          <path
            d={`M ${x} 58 L ${x + 68} 58 L ${x + 68} 82 Q ${x + 34} 102 ${x} 82 Z`}
            fill={fabricMain}
            stroke="#1C0B04"
            strokeWidth="2.8"
          />
          {/* Pleat highlight & deep shadow folds */}
          <path d={`M ${x + 12} 59 L ${x + 22} 59 L ${x + 26} 88 L ${x + 14} 86 Z`} fill={fabricLight} />
          <path d={`M ${x + 42} 59 L ${x + 66} 59 L ${x + 66} 81 Q ${x + 56} 89 ${x + 44} 88 Z`} fill={fabricShadow} />
          <path d={`M ${x + 28} 60 L ${x + 31} 88`} stroke="#1C0B04" strokeWidth="1.5" />
          <path d={`M ${x + 44} 60 L ${x + 47} 87`} stroke="#1C0B04" strokeWidth="1.5" />
          {/* Braided gold border */}
          <path
            d={`M ${x + 2} 80 Q ${x + 34} 97 ${x + 66} 80 L ${x + 66} 88 Q ${x + 34} 103 ${x + 2} 88 Z`}
            fill={trimMain}
            stroke="#1C0B04"
            strokeWidth="2.2"
          />
          <path
            d={`M ${x + 44} 84 Q ${x + 55} 89 ${x + 65} 81 L ${x + 65} 87 Q ${x + 55} 94 ${x + 44} 91 Z`}
            fill={trimShadow}
          />
          {/* Hanging gold tassel between pleats */}
          {idx > 0 && (
            <g>
              <circle cx={x} cy="83" r="4" fill={trimMain} stroke="#1C0B04" strokeWidth="1.8" />
              <path d={`M ${x - 4} 86 L ${x + 4} 86 L ${x + 6} 99 L ${x - 6} 99 Z`} fill={trimMain} stroke="#1C0B04" strokeWidth="1.8" />
              <line x1={x} y1="89" x2={x} y2="98" stroke={trimShadow} strokeWidth="1.5" />
            </g>
          )}
          {/* Brass curtain ring */}
          <circle cx={x + 10} cy="56" r="6" fill="none" stroke="#1C0B04" strokeWidth="4.2" />
          <circle cx={x + 10} cy="56" r="6" fill="none" stroke={trimMain} strokeWidth="2.2" />
        </g>
      ))}
    </svg>
  );
};

/**
 * Illustrated 2D cartoon medallions with beveled brass rims, rivets, and cel-shaded detail
 * matching the craftsmanship of transition_shop_door_v3.jpg.
 */
export const CartoonMenuMedallion: React.FC<{ themeId: string }> = ({ themeId }) => {
  const questCrest = useIceCrestSprite(QUEST_SEAL_LOGO_PATH, themeId === 'quest');

  if (themeId === 'quest') {
    return (
      <div className="relative w-full h-full select-none pointer-events-none">
        <svg viewBox="0 0 120 120" className="w-full h-full block pointer-events-none select-none" aria-hidden="true">
          <path
            d="M60 6 L72 13 L86 11 L93 24 L107 28 L108 42 L116 54 L110 68 L113 82 L101 91 L97 105 L82 107 L71 116 L57 111 L43 115 L33 104 L18 102 L15 87 L6 76 L11 62 L6 48 L15 36 L17 22 L31 19 L42 9 L55 12 Z"
            fill="#22A8E8"
            stroke="#1C0B04"
            strokeWidth="3.8"
          />
          <path
            d="M 16 74 A 46 46 0 0 0 104 74 A 46 46 0 0 1 16 74 Z"
            fill="#1173A8"
          />
          <circle cx="60" cy="60" r="41" fill="#1783BD" stroke="#1C0B04" strokeWidth="3.2" />
          <circle cx="60" cy="60" r="34" fill="#32B7F5" stroke="#1C0B04" strokeWidth="2.4" />
          <path d="M 30 43 A 32 32 0 0 1 79 31" fill="none" stroke="#BAE6FD" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
        <div
          aria-hidden="true"
          className="absolute inset-[22%] rounded-full overflow-hidden flex items-center justify-center pointer-events-none"
        >
          <img
            src={questCrest.src}
            alt=""
            referrerPolicy="no-referrer"
            draggable={false}
            style={
              questCrest.isProcessed
                ? { transform: 'scale(1.42)' }
                : {
                    transform: 'scale(1.42)',
                    mixBlendMode: 'multiply',
                    filter: 'saturate(1.6) contrast(1.25)',
                  }
            }
            className="w-full h-full object-contain pointer-events-none select-none"
          />
        </div>
      </div>
    );
  }

  if (themeId === 'heroes') {
    return (
      <div className="relative w-full h-full select-none pointer-events-none">
        <svg viewBox="0 0 120 120" className="w-full h-full block pointer-events-none select-none" aria-hidden="true">
          {/* 12 notched mechanical gear teeth around outer brass dial */}
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = i * 30;
            return (
              <rect
                key={i}
                x="55"
                y="3"
                width="10"
                height="12"
                rx="2"
                fill="#9B8340"
                stroke="#1C0B04"
                strokeWidth="2.6"
                transform={`rotate(${angle} 60 60)`}
              />
            );
          })}
          {/* Outer beveled brass lock wheel */}
          <circle cx="60" cy="60" r="50" fill="#9B8340" stroke="#1C0B04" strokeWidth="3.6" />
          <path d="M 18 82 A 46 46 0 0 0 102 82" fill="none" stroke="#6E5B27" strokeWidth="7" strokeLinecap="round" />
          <circle cx="60" cy="60" r="45.5" fill="none" stroke="#D4A843" strokeWidth="2" opacity="0.7" />

          {/* 4 cardinal steel locking lugs */}
          {[0, 90, 180, 270].map((deg) => (
            <g key={deg} transform={`rotate(${deg} 60 60)`}>
              <rect x="54" y="6" width="12" height="10" rx="2" fill="#7C8594" stroke="#1C0B04" strokeWidth="2.2" />
              <circle cx="60" cy="11" r="1.8" fill="#1C0B04" />
            </g>
          ))}

          {/* Deep sapphire mechanical lock core */}
          <circle cx="60" cy="60" r="39" fill="#102C68" stroke="#1C0B04" strokeWidth="3.2" />
          <path d="M 24 66 A 36 36 0 0 0 96 66 A 36 36 0 0 1 24 66 Z" fill="#081A42" />
          <path d="M 30 40 A 33 33 0 0 1 80 29" fill="none" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" opacity="0.65" />

          {/* Subtle tumbler dial tick marks inside cylinder */}
          <circle
            cx="60"
            cy="60"
            r="34"
            fill="none"
            stroke="#60A5FA"
            strokeWidth="2"
            strokeDasharray="3 5.9"
            opacity="0.55"
          />
          <circle cx="60" cy="60" r="30.5" fill="none" stroke="#D4A843" strokeWidth="1.6" opacity="0.7" />
        </svg>

        {/* M and Sword crest centered inside rotating lock dial */}
        <div
          aria-hidden="true"
          className="absolute inset-[17%] flex items-center justify-center pointer-events-none"
        >
          <img
            src={HEROES_LOCK_LOGO_PATH}
            alt=""
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full object-contain drop-shadow-[0_2px_0_#1C0B04] pointer-events-none select-none"
          />
        </div>
      </div>
    );
  }

  let fieldColor = '#8C1D24';
  let fieldShadow = '#5E0E14';
  let symbol: React.ReactNode = null;

  switch (themeId) {
    case 'santuario':
      fieldColor = '#9B1C24';
      fieldShadow = '#630E13';
      symbol = (
        <g>
          <path
            d="M 33 69 C 33 47 45 33 61 29 L 54 19 L 70 26 C 80 31 86 40 87 50 L 76 50 L 80 61 L 64 58 C 60 70 53 77 43 81 Z"
            fill="#E8B639"
            stroke="#1C0B04"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path d="M 42 74 C 46 61 52 52 63 47" fill="none" stroke="#9F7418" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M 39 58 C 43 49 48 43 57 39" fill="none" stroke="#9F7418" strokeWidth="2" strokeLinecap="round" />
          <circle cx="69" cy="40" r="2.8" fill="#1C0B04" />
        </g>
      );
      break;

    case 'gacha':
      fieldColor = '#34246E';
      fieldShadow = '#20134A';
      symbol = (
        <g>
          <circle cx="58" cy="58" r="32" fill="none" stroke="#9B8340" strokeWidth="3" strokeDasharray="6 4" />
          <polygon
            points="58,20 66,48 94,56 66,64 58,92 50,64 22,56 50,48"
            fill="#38BDF8"
            stroke="#1C0B04"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <polygon points="58,31 63,51 82,56 63,61 58,81 53,61 34,56 53,51" fill="#FDE047" stroke="#1C0B04" strokeWidth="1.6" />
          <circle cx="58" cy="56" r="4.5" fill="#FFFFFF" stroke="#1C0B04" strokeWidth="1.8" />
        </g>
      );
      break;

    case 'forge':
      fieldColor = '#3B3635';
      fieldShadow = '#211D1C';
      symbol = (
        <g>
          <path
            d="M 40 54 C 38 38 49 26 58 19 C 65 31 76 35 76 54 Z"
            fill="#F97316"
            stroke="#1C0B04"
            strokeWidth="2.8"
          />
          <path d="M 49 53 C 49 42 54 34 59 29 C 63 36 68 41 68 53 Z" fill="#FACC15" />
          <path
            d="M 27 52 L 87 52 L 83 64 L 68 64 L 74 81 L 40 81 L 46 64 L 34 62 Z"
            fill="#7C8594"
            stroke="#1C0B04"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <rect x="33" y="54" width="49" height="4" fill="#A5B0C2" />
          <rect x="44" y="64" width="26" height="6" fill="#4D5461" />
        </g>
      );
      break;

    case 'bar':
      fieldColor = '#581C4C';
      fieldShadow = '#310C2A';
      symbol = (
        <g>
          <path
            d="M 32 30 L 84 30 L 58 60 Z"
            fill="#F472B6"
            stroke="#1C0B04"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path d="M 39 36 L 77 36 L 58 57 Z" fill="#FB923C" stroke="#1C0B04" strokeWidth="1.6" />
          <line x1="58" y1="60" x2="58" y2="82" stroke="#1C0B04" strokeWidth="5.5" strokeLinecap="round" />
          <line x1="58" y1="60" x2="58" y2="82" stroke="#FDE047" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="43" y="80" width="30" height="6" rx="3" fill="#FDE047" stroke="#1C0B04" strokeWidth="2.4" />
          <circle cx="71" cy="27" r="6" fill="#38BDF8" stroke="#1C0B04" strokeWidth="2.2" />
          <path d="M 62 42 L 73 22" stroke="#FEF08A" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );
      break;

    case 'tavern':
      fieldColor = '#6B381B';
      fieldShadow = '#45210C';
      symbol = (
        <g>
          <path d="M 73 48 L 85 48 L 85 70 L 73 70" fill="none" stroke="#1C0B04" strokeWidth="7" strokeLinejoin="round" />
          <path d="M 73 48 L 85 48 L 85 70 L 73 70" fill="none" stroke="#9B8340" strokeWidth="3.2" strokeLinejoin="round" />
          <rect x="35" y="42" width="40" height="39" rx="4" fill="#C47429" stroke="#1C0B04" strokeWidth="3.2" />
          <line x1="47" y1="44" x2="47" y2="79" stroke="#5A2A0E" strokeWidth="2" />
          <line x1="62" y1="44" x2="62" y2="79" stroke="#5A2A0E" strokeWidth="2" />
          <rect x="35" y="54" width="40" height="6" fill="#7C8594" stroke="#1C0B04" strokeWidth="2" />
          <rect x="35" y="70" width="40" height="6" fill="#7C8594" stroke="#1C0B04" strokeWidth="2" />
          <path
            d="M 32 42 C 32 32 44 28 52 31 C 58 26 69 28 72 34 C 80 35 80 44 73 46 L 37 46 C 33 46 32 44 32 42 Z"
            fill="#FFFBEB"
            stroke="#1C0B04"
            strokeWidth="2.8"
          />
        </g>
      );
      break;

    case 'cooking':
      fieldColor = '#8A331C';
      fieldShadow = '#591C0B';
      symbol = (
        <g>
          <rect x="69" y="54" width="23" height="8" rx="3" fill="#525966" stroke="#1C0B04" strokeWidth="2.8" />
          <circle cx="51" cy="58" r="22" fill="#464C57" stroke="#1C0B04" strokeWidth="3.2" />
          <circle cx="51" cy="58" r="15" fill="#2A2E36" stroke="#1C0B04" strokeWidth="1.8" />
          <path
            d="M 40 55 C 39 46 53 44 60 50 C 65 55 61 66 52 66 C 43 66 40 62 40 55 Z"
            fill="#FFFFFF"
            stroke="#1C0B04"
            strokeWidth="2.4"
          />
          <circle cx="52" cy="56" r="5.5" fill="#FACC15" stroke="#1C0B04" strokeWidth="2" />
        </g>
      );
      break;

    case 'world':
      fieldColor = '#1F6E73';
      fieldShadow = '#114549';
      symbol = (
        <g>
          <circle cx="58" cy="58" r="26" fill="none" stroke="#E8B639" strokeWidth="5" />
          <circle cx="58" cy="58" r="26" fill="none" stroke="#1C0B04" strokeWidth="2" />
          <polygon
            points="58,23 65,51 93,58 65,65 58,93 51,65 23,58 51,51"
            fill="#E8B639"
            stroke="#1C0B04"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <polygon points="58,23 65,51 58,58" fill="#B3851D" />
          <polygon points="58,93 51,65 58,58" fill="#B3851D" />
          <circle cx="58" cy="58" r="5" fill="#18B86A" stroke="#1C0B04" strokeWidth="2" />
        </g>
      );
      break;

    case 'combat':
      fieldColor = '#8C1A20';
      fieldShadow = '#590C10';
      symbol = (
        <g>
          <line x1="33" y1="81" x2="81" y2="33" stroke="#1C0B04" strokeWidth="8" strokeLinecap="round" />
          <line x1="33" y1="81" x2="81" y2="33" stroke="#B57A42" strokeWidth="4" strokeLinecap="round" />
          <line x1="81" y1="81" x2="33" y2="33" stroke="#1C0B04" strokeWidth="8" strokeLinecap="round" />
          <line x1="81" y1="81" x2="33" y2="33" stroke="#B57A42" strokeWidth="4" strokeLinecap="round" />
          <path d="M 27 31 L 47 35 L 41 54 C 30 50 25 40 27 31 Z" fill="#94A3B8" stroke="#1C0B04" strokeWidth="2.8" />
          <path d="M 87 31 L 67 35 L 73 54 C 84 50 89 40 87 31 Z" fill="#94A3B8" stroke="#1C0B04" strokeWidth="2.8" />
        </g>
      );
      break;

    case 'inventory':
      fieldColor = '#5E3219';
      fieldShadow = '#3B1C0B';
      symbol = (
        <g>
          <rect x="29" y="41" width="58" height="38" rx="5" fill="#9B5325" stroke="#1C0B04" strokeWidth="3.2" />
          <rect x="29" y="56" width="58" height="23" rx="3" fill="#6E3512" />
          <line x1="48" y1="43" x2="48" y2="77" stroke="#4F240A" strokeWidth="2" />
          <line x1="68" y1="43" x2="68" y2="77" stroke="#4F240A" strokeWidth="2" />
          <rect x="37" y="41" width="8" height="38" fill="#D4A843" stroke="#1C0B04" strokeWidth="2.4" />
          <rect x="71" y="41" width="8" height="38" fill="#D4A843" stroke="#1C0B04" strokeWidth="2.4" />
          <line x1="29" y1="54" x2="87" y2="54" stroke="#1C0B04" strokeWidth="3.2" />
          <rect x="52" y="48" width="12" height="15" rx="2" fill="#E8B639" stroke="#1C0B04" strokeWidth="2.4" />
          <circle cx="58" cy="54" r="2.2" fill="#18B86A" />
        </g>
      );
      break;

    case 'order':
      fieldColor = '#4A2078';
      fieldShadow = '#2B0F4D';
      symbol = (
        <g>
          <path
            d="M 28 71 L 32 37 L 48 51 L 58 29 L 68 51 L 84 37 L 88 71 Z"
            fill="#E8B639"
            stroke="#1C0B04"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <rect x="28" y="71" width="60" height="11" rx="3" fill="#9F7418" stroke="#1C0B04" strokeWidth="2.8" />
          <circle cx="58" cy="57" r="4.8" fill="#38BDF8" stroke="#1C0B04" strokeWidth="2" />
          <circle cx="41" cy="61" r="3" fill="#EF4444" stroke="#1C0B04" strokeWidth="1.6" />
          <circle cx="75" cy="61" r="3" fill="#EF4444" stroke="#1C0B04" strokeWidth="1.6" />
        </g>
      );
      break;

    case 'story':
    default:
      fieldColor = '#7D2930';
      fieldShadow = '#4F151A';
      symbol = (
        <g>
          <path
            d="M 27 37 Q 43 32 58 39 L 58 77 Q 43 71 27 75 Z"
            fill="#F6E6C2"
            stroke="#1C0B04"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M 89 37 Q 73 32 58 39 L 58 77 Q 73 71 89 75 Z"
            fill="#DFC48D"
            stroke="#1C0B04"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <line x1="34" y1="48" x2="50" y2="48" stroke="#7D2930" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="34" y1="56" x2="50" y2="56" stroke="#7D2930" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="34" y1="64" x2="47" y2="64" stroke="#7D2930" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="66" y1="48" x2="82" y2="48" stroke="#7D2930" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="66" y1="56" x2="82" y2="56" stroke="#7D2930" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
      break;
  }

  return (
    <svg viewBox="0 0 116 116" className="w-full h-full block pointer-events-none select-none" aria-hidden="true">
      {/* Beveled Olive-Brass Frame matching transition_shop_door_v3.jpg */}
      <circle cx="58" cy="58" r="54" fill="#9B8340" stroke="#1C0B04" strokeWidth="3.8" />
      <circle cx="58" cy="58" r="49" fill="none" stroke="#BDA458" strokeWidth="2" opacity="0.7" />
      <path d="M 14 82 A 50 50 0 0 0 102 82" fill="none" stroke="#6E5B27" strokeWidth="7" />
      {/* Inner recessed circular field */}
      <circle cx="58" cy="58" r="42" fill={fieldColor} stroke="#1C0B04" strokeWidth="3.2" />
      <path d="M 19 64 A 40 40 0 0 0 97 64 A 40 40 0 0 1 19 64 Z" fill={fieldShadow} />
      {/* 8 brass rivets around bezel */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const cx = 58 + Math.cos(rad) * 48;
        const cy = 58 + Math.sin(rad) * 48;
        return <circle key={deg} cx={cx} cy={cy} r="2.7" fill="#6E5B27" stroke="#1C0B04" strokeWidth="1.6" />;
      })}
      {symbol}
    </svg>
  );
};
