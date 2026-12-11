import { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';

const NOTE_ASSETS = {
  USD: {
    src: '/usd.svg',
    alt: 'US Dollar Banknote',
    issuer: 'FEDERAL RESERVE NOTE',
    series: 'SERIES 2026 · WASHINGTON D.C.',
    accentColor: '#16a34a',
  },
  INR: {
    src: '/inr.svg',
    alt: 'Indian Rupee Banknote',
    issuer: 'RESERVE BANK OF INDIA',
    series: 'GUARANTEED BY THE CENTRAL GOVT.',
    accentColor: '#0284c7',
  },
  EUR: {
    src: '/euro.svg',
    alt: 'Euro Banknote',
    issuer: 'EUROPEAN CENTRAL BANK',
    series: 'BCE · ECB · EZB · EKT · EKP',
    accentColor: '#2563eb',
  },
  GBP: {
    src: '/pound.svg',
    alt: 'British Pound Banknote',
    issuer: 'BANK OF ENGLAND',
    series: 'LONDON · STERLING TREASURY',
    accentColor: '#7c3aed',
  },
  JPY: {
    src: '/yen.png',
    alt: 'Japanese Yen Banknote',
    issuer: 'NIPPON GINKO · BANK OF JAPAN',
    series: 'TOKYO · YEN SPECIMEN',
    accentColor: '#e11d48',
  },
};

export default function CurrencyNoteBg({ currency }) {
  const code = currency?.code || 'USD';
  const symbol = currency?.symbol || '$';
  const note = NOTE_ASSETS[code] || NOTE_ASSETS.USD;

  const [imgFailed, setImgFailed] = useState(false);
  const cardRef = useRef(null);
  const glareRef = useRef(null);

  useEffect(() => {
    setImgFailed(false);
  }, [code]);

  // Tactile banknote flip-in when switching currency
  useEffect(() => {
    if (!cardRef.current) return;
    gsap.fromTo(
      cardRef.current,
      { opacity: 0, y: 20, scale: 0.93, rotateY: -12 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        rotateY: 0,
        duration: 0.65,
        ease: 'back.out(1.5)',
      }
    );
  }, [code]);

  // Interactive 3D tilt + holographic foil glare on mouse move
  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;

    gsap.to(cardRef.current, {
      rotateY: nx * 14,
      rotateX: -ny * 12,
      duration: 0.4,
      ease: 'power2.out',
      transformPerspective: 900,
    });

    if (glareRef.current) {
      gsap.to(glareRef.current, {
        opacity: 0.32,
        x: nx * 120,
        y: ny * 80,
        duration: 0.4,
      });
    }
  };

  const handleMouseLeave = () => {
    if (!cardRef.current) return;
    gsap.to(cardRef.current, {
      rotateY: 0,
      rotateX: 0,
      duration: 0.6,
      ease: 'power3.out',
    });
    if (glareRef.current) {
      gsap.to(glareRef.current, { opacity: 0, duration: 0.5 });
    }
  };

  return (
    <div className="hero-stagger relative w-full max-w-[460px] mx-auto lg:mx-0">
      {/* Decorative Offset Backing Plate */}
      <div
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-subtle)',
        }}
        className="absolute -inset-2 translate-x-2 translate-y-2 rounded-3xl border opacity-75"
      />

      {/* Main Physical Banknote Specimen Card */}
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        data-cursor={`${code} NOTE`}
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-subtle)',
        }}
        className="relative overflow-hidden rounded-2xl border p-3 shadow-[0_24px_50px_rgba(0,0,0,0.22)] will-change-transform"
      >
        {/* Top Specimen Header Bar */}
        <div className="mb-2.5 flex items-center justify-between px-1 font-mono-tech text-[9px] font-bold tracking-[0.18em] uppercase">
          <span className="flex items-center gap-1.5">
            <span
              style={{ backgroundColor: 'var(--accent)' }}
              className="h-2 w-2 rounded-full"
            />
            {note.issuer}
          </span>
          <span
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-text)',
            }}
            className="rounded px-2 py-0.5 text-[9px] font-extrabold"
          >
            {code} · {symbol}
          </span>
        </div>

        {/* Full-Color Banknote Window (True 2.25:1 Proportion, Full Opacity) */}
        <div
          style={{ borderColor: 'var(--border-subtle)' }}
          className="relative aspect-[2.25/1] w-full overflow-hidden rounded-xl border"
        >
          {!imgFailed ? (
            <img
              src={note.src}
              alt={note.alt}
              onError={() => setImgFailed(true)}
              draggable="false"
              className="h-full w-full object-cover object-center transition-transform duration-500 hover:scale-105"
            />
          ) : (
            <div
              style={{ backgroundColor: 'var(--bg-elevated)' }}
              className="flex h-full w-full items-center justify-center font-serif-editorial text-7xl"
            >
              {symbol} {code}
            </div>
          )}

          {/* Subtle Intaglio Inner Frame */}
          <div className="pointer-events-none absolute inset-2 rounded-lg border border-white/35" />

          {/* Corner Denomination Medallion */}
          <div className="pointer-events-none absolute top-2.5 left-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-white/50 bg-black/45 font-mono-tech text-xs font-extrabold text-white backdrop-blur-md shadow-md">
            {symbol}
          </div>

          {/* Interactive Holographic Light Sheen */}
          <div
            ref={glareRef}
            style={{
              background:
                'radial-gradient(circle at center, rgba(255,255,255,0.85) 0%, transparent 65%)',
            }}
            className="pointer-events-none absolute -inset-16 opacity-0 mix-blend-overlay"
          />
        </div>

        {/* Bottom Mint Serial Footer */}
        <div
          style={{ color: 'var(--text-muted)' }}
          className="mt-2.5 flex items-center justify-between px-1 font-mono-tech text-[9px] font-semibold tracking-[0.16em] uppercase"
        >
          <span className="truncate">{note.series}</span>
          <span className="shrink-0 font-bold">NO. 2026-{code}</span>
        </div>
      </div>
    </div>
  );
}