import { useState, useEffect } from 'react';

const NOTE_ASSETS = {
  USD: {
    src: '/usd.svg',
    alt: 'US Dollar Banknotes',
  },
  INR: {
    src: '/inr.svg',
    alt: 'Indian Rupee Banknotes',
  },
  EUR: {
    src: '/euro.svg',
    alt: 'Euro Banknotes',
  },
  GBP: {
    src: '/pound.svg',
    alt: 'British Pound Banknotes',
  },
  JPY: {
    src: '/yen.png',
    alt: 'Japanese Yen Banknotes',
  },
};

export default function CurrencyNoteBg({ currency, theme = 'paper' }) {
  const code = currency?.code || 'USD';
  const note = NOTE_ASSETS[code] || NOTE_ASSETS.USD;
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [code]);

  return (
    <div
      aria-hidden="true"
      className="hero-watermark pointer-events-none absolute inset-0 flex items-center justify-end overflow-hidden select-none pr-0 sm:pr-4"
    >
      <div
        key={code}
        style={{
          WebkitMaskImage:
            'radial-gradient(ellipse 78% 78% at 58% 50%, #000 38%, transparent 100%)',
          maskImage:
            'radial-gradient(ellipse 78% 78% at 58% 50%, #000 38%, transparent 100%)',
        }}
        className="relative w-[360px] sm:w-[560px] md:w-[680px] -rotate-2 transition-all duration-500"
      >
        {!imgFailed ? (
          <img
            src={note.src}
            alt={note.alt}
            onError={() => setImgFailed(true)}
            draggable="false"
            className={`h-[230px] sm:h-[310px] w-full rounded-2xl object-cover transition-all duration-500 ${
              theme === 'paper'
                ? 'opacity-[0.17] grayscale contrast-125 mix-blend-multiply'
                : 'opacity-[0.15] grayscale contrast-125 mix-blend-screen'
            }`}
          />
        ) : (
          <div className="flex h-[240px] w-full items-center justify-center font-serif-editorial text-[11rem] opacity-[0.06]">
            {currency?.symbol} {code}
          </div>
        )}
      </div>
    </div>
  );
}