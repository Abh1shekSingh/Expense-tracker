import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

export default function Preloader({ onComplete }) {
  const loaderRef = useRef(null);
  const [progress, setProgress] = useState(0);

  useGSAP(() => {
    const counter = { val: 0 };
    const tl = gsap.timeline();

    tl.to(counter, {
      val: 100,
      duration: 1.0,
      ease: 'power3.inOut',
      onUpdate: () => setProgress(Math.round(counter.val)),
    }).to(loaderRef.current, {
      yPercent: -100,
      duration: 0.85,
      ease: 'expo.inOut',
      onStart: () => {
        // Start hero choreography right as the curtain lifts
        if (onComplete) onComplete();
      },
    });
  }, { scope: loaderRef });

  return (
    <div
      ref={loaderRef}
      style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
      className="fixed inset-0 z-[10000] flex flex-col justify-between p-8"
    >
      <div className="flex items-center justify-between font-mono-tech text-xs font-bold tracking-[0.25em] uppercase">
        <span>EXPENSE TRACKER</span>
        <span>LOADING</span>
      </div>

      <div className="overflow-hidden">
        <p className="font-serif-editorial tabular-nums text-8xl sm:text-[11rem] leading-none tracking-tight">
          {String(progress).padStart(3, '0')}
          <span className="italic text-4xl sm:text-6xl">%</span>
        </p>
      </div>

      <div className="flex items-center justify-between border-t border-current/20 pt-4 font-mono-tech text-[11px] uppercase tracking-widest">
        <span>Getting your money summary ready</span>
        <span>PLEASE WAIT</span>
      </div>
    </div>
  );
}