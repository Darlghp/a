import type { CharacterConfig, YandereExpression } from '../types/game';

interface CharacterPortraitProps {
  config: CharacterConfig;
  expression?: YandereExpression;
  isFemale?: boolean;
  size?: number;
  className?: string;
}

export function CharacterPortrait({
  config,
  expression = 'cute',
  isFemale = false,
  size = 240,
  className = '',
}: CharacterPortraitProps) {
  const isDarkExpr =
    expression === 'cold' ||
    expression === 'jealous' ||
    expression === 'obsessed' ||
    expression === 'hollow';

  const isObsessed = expression === 'obsessed';
  const headTilt =
    expression === 'hollow' ? 8 : isObsessed ? 6 : expression === 'curious' ? 3 : 0;

  const eyeOpen = expression === 'cold' || expression === 'jealous' ? 0.64 : isObsessed ? 1.14 : 1;
  const pupilSize = expression === 'hollow' ? 2.6 : isObsessed ? 3.8 : 6.2;
  const showHighlight = expression !== 'hollow' && expression !== 'cold';
  const uid = `${config.firstName}_${expression}`.replace(/[^a-zA-Z0-9_]/g, '');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 240 240"
      className={className}
      role="img"
      aria-label={`${config.firstName} ${config.lastName}`}
    >
      <defs>
        <linearGradient id={`bg_${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={isObsessed ? '#2b0918' : isDarkExpr ? '#1e0f1c' : '#262130'} />
          <stop offset="100%" stopColor={isObsessed ? '#0d0409' : '#120f18'} />
        </linearGradient>
        <linearGradient id={`shade_${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={isObsessed ? 'rgba(14,0,8,0.95)' : 'rgba(12,4,18,0.74)'} />
          <stop offset="70%" stopColor={isObsessed ? 'rgba(32,2,14,0.45)' : 'rgba(12,4,18,0.18)'} />
          <stop offset="100%" stopColor="rgba(12,4,18,0)" />
        </linearGradient>
        <radialGradient id={`irisGlow_${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ff2e58" stopOpacity="1" />
          <stop offset="70%" stopColor="#a80f30" stopOpacity="1" />
          <stop offset="100%" stopColor="#420412" stopOpacity="1" />
        </radialGradient>
        <radialGradient id={`vig_${uid}`} cx="50%" cy="50%" r="55%">
          <stop offset="52%" stopColor="rgba(0,0,0,0)" />
          <stop offset="100%" stopColor={isObsessed ? 'rgba(92,4,22,0.62)' : 'rgba(0,0,0,0.4)'} />
        </radialGradient>
      </defs>

      <rect width="240" height="240" rx="14" fill={`url(#bg_${uid})`} />

      {/* Back Hair */}
      {(config.hairStyle === 'long' || config.hairStyle === 'wavy') && (
        <path
          d="M48,96 C42,164 40,212 50,238 L190,238 C200,212 198,164 192,96 Z"
          fill={config.hairColor}
        />
      )}
      {config.hairStyle === 'bob' && (
        <path
          d="M54,94 C50,148 56,176 72,180 L168,180 C184,176 190,148 186,94 Z"
          fill={config.hairColor}
        />
      )}
      {config.hairStyle === 'ponytail' && (
        <path
          d="M158,64 C198,74 214,132 196,204 C180,170 176,126 154,96 Z"
          fill={config.hairColor}
        />
      )}
      {config.hairStyle === 'twintails' && (
        <>
          <path d="M58,82 C22,102 18,162 34,218 C52,188 58,136 68,108 Z" fill={config.hairColor} />
          <path d="M182,82 C218,102 222,162 206,218 C188,188 182,136 172,108 Z" fill={config.hairColor} />
        </>
      )}

      {/* Shoulders & Outfit */}
      <g>
        <path
          d="M40,240 C48,196 80,180 120,180 C160,180 192,196 200,240 Z"
          fill={config.outfitColor}
        />
        <path d="M98,182 L120,224 L142,182 Z" fill="#efeae4" />
        {isFemale ? (
          <path d="M112,202 L128,202 L124,224 L120,218 L116,224 Z" fill="#9e1c36" />
        ) : (
          <path d="M116,196 L124,196 L127,232 L120,240 L113,232 Z" fill="#9e1c36" />
        )}
        <path d="M96,178 L112,200 L120,188 L128,200 L144,178" fill="none" stroke="#dbd3ca" strokeWidth="4" />
      </g>

      {config.accessory === 'scarf' && (
        <g>
          <path d="M78,176 C96,194 144,194 162,176 L160,198 C142,214 98,214 80,198 Z" fill="#8f1d34" />
          <rect x="132" y="198" width="20" height="42" rx="4" fill="#a8243e" />
        </g>
      )}

      {config.accessory === 'necklace' && (
        <path d="M98,188 Q120,212 142,188" fill="none" stroke="#e0c77d" strokeWidth="2.5" />
      )}

      {/* Head Group */}
      <g transform={`rotate(${headTilt}, 120, 140)`}>
        <rect x="104" y="156" width="32" height="32" rx="8" fill={config.skinTone} />
        <ellipse cx="120" cy="166" rx="16" ry="6" fill="rgba(0,0,0,0.14)" />

        <ellipse cx="66" cy="122" rx="8" ry="12" fill={config.skinTone} />
        <ellipse cx="174" cy="122" rx="8" ry="12" fill={config.skinTone} />

        <path
          d="M68,96 C68,62 92,46 120,46 C148,46 172,62 172,96 C172,138 150,168 120,170 C90,168 68,138 68,96 Z"
          fill={config.skinTone}
        />

        {/* Heavy atmospheric shadow over upper face on eerie/obsessive expressions */}
        {isDarkExpr && (
          <>
            <path
              d="M68,96 C68,62 92,46 120,46 C148,46 172,62 172,96 L172,138 L68,138 Z"
              fill={`url(#shade_${uid})`}
            />
            {isObsessed && (
              <g stroke="rgba(14,0,8,0.58)" strokeWidth="1.8">
                <line x1="76" y1="68" x2="73" y2="104" />
                <line x1="86" y1="60" x2="84" y2="101" />
                <line x1="96" y1="58" x2="95" y2="96" />
                <line x1="144" y1="58" x2="145" y2="96" />
                <line x1="154" y1="60" x2="156" y2="101" />
                <line x1="164" y1="68" x2="167" y2="104" />
              </g>
            )}
          </>
        )}

        {/* Blush (intense crimson haze when obsessed!) */}
        {(expression === 'cute' ||
          expression === 'happy' ||
          expression === 'shy' ||
          isObsessed) && (
          <>
            <ellipse
              cx="84"
              cy="137"
              rx={isObsessed ? 16 : 12}
              ry={isObsessed ? 8 : 6}
              fill={isObsessed ? 'rgba(215,38,76,0.46)' : 'rgba(235,130,145,0.28)'}
            />
            <ellipse
              cx="156"
              cy="137"
              rx={isObsessed ? 16 : 12}
              ry={isObsessed ? 8 : 6}
              fill={isObsessed ? 'rgba(215,38,76,0.46)' : 'rgba(235,130,145,0.28)'}
            />
          </>
        )}

        {/* Eyes */}
        {[92, 148].map((cx) => (
          <g key={cx} transform={`translate(${cx}, 118) scale(1, ${eyeOpen})`}>
            {/* Subtle under-eye shadows when obsessed or hollow */}
            {(isObsessed || expression === 'hollow') && (
              <path
                d="M-13,12 Q0,17 13,12"
                fill="none"
                stroke="rgba(45,12,28,0.45)"
                strokeWidth="2.2"
              />
            )}
            <ellipse cx="0" cy="0" rx="14.5" ry="13.5" fill="#fcfafb" />
            <ellipse
              cx="0"
              cy="1"
              rx={isObsessed ? 10.5 : 9}
              ry={isObsessed ? 11.5 : 10.5}
              fill={isObsessed ? `url(#irisGlow_${uid})` : config.eyeColor}
            />
            <circle cx="0" cy="1.5" r={pupilSize} fill="#0e0a12" />
            {isObsessed && (
              <>
                <circle
                  cx="0"
                  cy="1.5"
                  r="7.8"
                  fill="none"
                  stroke="rgba(255,140,170,0.85)"
                  strokeWidth="1.4"
                />
                <circle cx="0" cy="1.5" r="1.4" fill="#ff8ca6" />
              </>
            )}
            {expression === 'hollow' && (
              <circle cx="0" cy="1.5" r="1.3" fill="rgba(255,70,104,0.72)" />
            )}
            {showHighlight && !isObsessed && (
              <>
                <circle cx="-3.5" cy="-4.5" r="3.2" fill="#fff" />
                <circle cx="3" cy="5" r="1.4" fill="rgba(255,255,255,0.75)" />
              </>
            )}
            <path
              d="M-15,-5 Q0,-15 15,-5"
              fill="none"
              stroke="#19141f"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
          </g>
        ))}

        {/* Eyebrows */}
        <path
          d={
            expression === 'jealous' || expression === 'cold'
              ? 'M78,94 L104,100'
              : expression === 'shy' || isObsessed
              ? 'M78,98 L104,90'
              : 'M78,96 Q91,92 104,96'
          }
          stroke={config.hairColor}
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d={
            expression === 'jealous' || expression === 'cold'
              ? 'M162,94 L136,100'
              : expression === 'shy' || isObsessed
              ? 'M162,98 L136,90'
              : 'M136,96 Q149,92 162,96'
          }
          stroke={config.hairColor}
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />

        <path d="M120,130 L118,136" stroke="rgba(90,55,48,0.45)" strokeWidth="2" strokeLinecap="round" />

        {config.accessory === 'bandage' && (
          <rect
            x="146"
            y="134"
            width="20"
            height="9"
            rx="2"
            transform="rotate(-12, 156, 138)"
            fill="#ece5dd"
            stroke="#c5bcb2"
            strokeWidth="1"
          />
        )}

        {/* Mouth */}
        {expression === 'happy' || expression === 'cute' ? (
          <path d="M108,148 Q120,159 132,148" fill="none" stroke="#613039" strokeWidth="2.8" strokeLinecap="round" />
        ) : isObsessed ? (
          <path
            d="M101,146 Q120,170 139,146"
            fill="rgba(120,18,38,0.22)"
            stroke="#4a1420"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        ) : expression === 'hollow' ? (
          <ellipse cx="120" cy="150" rx="4.5" ry="6" fill="none" stroke="#4f2730" strokeWidth="2.4" />
        ) : (
          <path d="M111,150 L129,149" fill="none" stroke="#613039" strokeWidth="2.4" strokeLinecap="round" />
        )}

        {/* Hair Front & Bangs */}
        <path
          d="M58,98 C58,46 86,28 120,28 C154,28 182,46 182,98 L172,110 C166,86 154,68 140,86 L128,66 L116,90 L102,68 L88,88 C76,72 68,88 66,110 Z"
          fill={config.hairColor}
        />
        {config.hairStyle === 'spiky' && (
          <path d="M72,56 L62,28 L94,40 L114,16 L132,38 L166,22 L156,52" fill={config.hairColor} />
        )}

        {config.accessory === 'glasses' && (
          <g fill="none" stroke="#2c2d36" strokeWidth="2.8">
            <rect x="74" y="106" width="36" height="22" rx="6" />
            <rect x="130" y="106" width="36" height="22" rx="6" />
            <line x1="110" y1="116" x2="130" y2="116" />
          </g>
        )}

        {config.accessory === 'ribbon' && (
          <g transform="translate(120, 32)">
            <path d="M-26,-4 L-2,4 L-24,14 Z" fill="#a81e38" />
            <path d="M26,-4 L2,4 L24,14 Z" fill="#a81e38" />
            <circle cx="0" cy="4" r="6" fill="#c72845" />
          </g>
        )}
        {config.accessory === 'hairpin' && (
          <rect
            x="140"
            y="72"
            width="20"
            height="5"
            rx="2"
            transform="rotate(20, 150, 74)"
            fill="#d98ca0"
          />
        )}
        {config.accessory === 'headphones' && (
          <g>
            <path d="M62,102 C62,40 178,40 178,102" fill="none" stroke="#1e1e26" strokeWidth="8" />
            <rect x="52" y="96" width="16" height="34" rx="6" fill="#2c2d38" />
            <rect x="172" y="96" width="16" height="34" rx="6" fill="#2c2d38" />
          </g>
        )}
      </g>
      {isDarkExpr && (
        <rect width="240" height="240" rx="14" fill={`url(#vig_${uid})`} pointerEvents="none" />
      )}
    </svg>
  );
}
