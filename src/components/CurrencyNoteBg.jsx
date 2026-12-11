export default function CurrencyNoteBg({ currency }) {
  const code = currency?.code || 'USD';
  const symbol = currency?.symbol || '$';

  return (
    <div
      aria-hidden="true"
      className="hero-watermark pointer-events-none absolute inset-0 flex items-center justify-end overflow-hidden select-none pr-2 sm:pr-6"
    >
      <svg
        key={code}
        viewBox="0 0 820 360"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-[250px] w-auto sm:h-[320px] opacity-[0.075] transition-opacity duration-500"
      >
        {/* Outer Banknote Frame & Perforated Security Border */}
        <rect
          x="12"
          y="12"
          width="796"
          height="336"
          rx="18"
          stroke="currentColor"
          strokeWidth="2"
        />
        <rect
          x="24"
          y="24"
          width="772"
          height="312"
          rx="12"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="6 4"
        />

        {/* Guilloche Repeating Security Wave Lines */}
        <path
          d="M40 70 Q 210 40, 410 70 T 780 70"
          stroke="currentColor"
          strokeWidth="0.9"
          opacity="0.6"
        />
        <path
          d="M40 290 Q 210 320, 410 290 T 780 290"
          stroke="currentColor"
          strokeWidth="0.9"
          opacity="0.6"
        />

        {/* Corner Denomination Seals */}
        <circle cx="66" cy="66" r="24" stroke="currentColor" strokeWidth="1.5" />
        <text
          x="66"
          y="73"
          textAnchor="middle"
          fill="currentColor"
          fontFamily="JetBrains Mono, monospace"
          fontSize="18"
          fontWeight="700"
        >
          {symbol}
        </text>

        <circle cx="754" cy="294" r="24" stroke="currentColor" strokeWidth="1.5" />
        <text
          x="754"
          y="301"
          textAnchor="middle"
          fill="currentColor"
          fontFamily="JetBrains Mono, monospace"
          fontSize="18"
          fontWeight="700"
        >
          {symbol}
        </text>

        {/* Top-Right & Bottom-Left Currency Code Watermark */}
        <text
          x="764"
          y="64"
          textAnchor="end"
          fill="currentColor"
          fontFamily="JetBrains Mono, monospace"
          fontSize="13"
          fontWeight="700"
          letterSpacing="4"
        >
          {code} // RESERVE NOTE
        </text>

        <text
          x="56"
          y="302"
          textAnchor="start"
          fill="currentColor"
          fontFamily="JetBrains Mono, monospace"
          fontSize="11"
          fontWeight="600"
          letterSpacing="3"
          opacity="0.75"
        >
          SERIAL NO. 2026-{code}-001
        </text>

        {/* CURRENCY-SPECIFIC CENTRAL ENGRAVING */}
        {code === 'INR' && (
          <g>
            {/* Bleed Lines (Authentic INR tactile edge marks) */}
            {[110, 122, 134, 226, 238, 250].map((yPos) => (
              <g key={yPos}>
                <line x1="12" y1={yPos} x2="36" y2={yPos} stroke="currentColor" strokeWidth="2.5" />
                <line x1="784" y1={yPos} x2="808" y2={yPos} stroke="currentColor" strokeWidth="2.5" />
              </g>
            ))}
            {/* Central Chakra / Rosette Medallion */}
            <circle cx="480" cy="180" r="96" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="480" cy="180" r="82" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" />
            {Array.from({ length: 24 }).map((_, i) => {
              const angle = (i * 15 * Math.PI) / 180;
              return (
                <line
                  key={i}
                  x1={480 + Math.cos(angle) * 28}
                  y1={180 + Math.sin(angle) * 28}
                  x2={480 + Math.cos(angle) * 82}
                  y2={180 + Math.sin(angle) * 82}
                  stroke="currentColor"
                  strokeWidth="0.9"
                />
              );
            })}
            <text
              x="480"
              y="196"
              textAnchor="middle"
              fill="currentColor"
              fontFamily="Instrument Serif, serif"
              fontSize="54"
            >
              ₹
            </text>
          </g>
        )}

        {code === 'USD' && (
          <g>
            {/* Federal Oval Treasury Medallion */}
            <ellipse cx="480" cy="180" rx="118" ry="88" stroke="currentColor" strokeWidth="1.75" />
            <ellipse
              cx="480"
              cy="180"
              rx="104"
              ry="74"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="4 3"
            />
            {/* Horizontal Engraving Line-Work */}
            {[-44, -22, 0, 22, 44].map((offset) => (
              <line
                key={offset}
                x1="395"
                y1={180 + offset}
                x2="565"
                y2={180 + offset}
                stroke="currentColor"
                strokeWidth="0.7"
                opacity="0.45"
              />
            ))}
            <text
              x="480"
              y="198"
              textAnchor="middle"
              fill="currentColor"
              fontFamily="Instrument Serif, serif"
              fontSize="62"
            >
              $
            </text>
          </g>
        )}

        {code === 'EUR' && (
          <g>
            {/* European Architectural Archway & Star Ring */}
            <path
              d="M390 255 V165 A90 90 0 0 1 570 165 V255"
              stroke="currentColor"
              strokeWidth="1.75"
            />
            <path
              d="M412 255 V168 A68 68 0 0 1 548 168 V255"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            {Array.from({ length: 12 }).map((_, i) => {
              const angle = (i * 30 * Math.PI) / 180;
              return (
                <circle
                  key={i}
                  cx={480 + Math.cos(angle) * 105}
                  cy={180 + Math.sin(angle) * 105}
                  r="3"
                  fill="currentColor"
                />
              );
            })}
            <text
              x="480"
              y="204"
              textAnchor="middle"
              fill="currentColor"
              fontFamily="Instrument Serif, serif"
              fontSize="58"
            >
              €
            </text>
          </g>
        )}

        {code === 'GBP' && (
          <g>
            {/* Vertical Metallic Security Thread */}
            <line
              x1="330"
              y1="24"
              x2="330"
              y2="336"
              stroke="currentColor"
              strokeWidth="3"
              strokeDasharray="14 6"
            />
            {/* Royal Octagonal Crest */}
            <polygon
              points="480,86 546,114 574,180 546,246 480,274 414,246 386,180 414,114"
              stroke="currentColor"
              strokeWidth="1.75"
            />
            <circle cx="480" cy="180" r="64" stroke="currentColor" strokeWidth="1" />
            <text
              x="480"
              y="198"
              textAnchor="middle"
              fill="currentColor"
              fontFamily="Instrument Serif, serif"
              fontSize="58"
            >
              £
            </text>
          </g>
        )}

        {code === 'JPY' && (
          <g>
            {/* Japanese Bank Seal (Hanko) & Concentric Sun Ring */}
            <circle cx="480" cy="180" r="92" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="480" cy="180" r="68" stroke="currentColor" strokeWidth="1" />
            <rect
              x="615"
              y="135"
              width="44"
              height="90"
              rx="6"
              stroke="currentColor"
              strokeWidth="1.75"
            />
            <text
              x="637"
              y="186"
              textAnchor="middle"
              fill="currentColor"
              fontFamily="JetBrains Mono, monospace"
              fontSize="14"
              fontWeight="700"
            >
              日本
            </text>
            <text
              x="480"
              y="198"
              textAnchor="middle"
              fill="currentColor"
              fontFamily="Instrument Serif, serif"
              fontSize="58"
            >
              ¥
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}