import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

export default function CustomCursor() {
  const cursorRef = useRef(null);
  const [label, setLabel] = useState('');
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;

    gsap.set(cursor, { xPercent: -50, yPercent: -50 });

    const xTo = gsap.quickTo(cursor, 'x', { duration: 0.22, ease: 'power3.out' });
    const yTo = gsap.quickTo(cursor, 'y', { duration: 0.22, ease: 'power3.out' });

    const onMouseMove = (e) => {
      xTo(e.clientX);
      yTo(e.clientY);

      const target = e.target.closest('[data-cursor]');
      if (target) {
        setLabel(target.getAttribute('data-cursor'));
        setIsActive(true);
      } else {
        setLabel('');
        setIsActive(false);
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    return () => window.removeEventListener('mousemove', onMouseMove);
  }, []);

  return (
    <div
      ref={cursorRef}
      style={{
        backgroundColor: isActive ? 'var(--accent)' : 'var(--text-primary)',
        color: isActive ? 'var(--accent-text)' : 'var(--bg-primary)',
      }}
      className={`pointer-events-none fixed top-0 left-0 z-[9999] hidden md:flex items-center justify-center rounded-full font-mono-tech text-[10px] font-semibold tracking-widest uppercase transition-[width,height] duration-300 ease-out shadow-md ${
        isActive ? 'h-9 px-3.5' : 'h-3 w-3'
      }`}
    >
      {isActive && <span>{label}</span>}
    </div>
  );
}