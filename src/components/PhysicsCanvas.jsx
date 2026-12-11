import { useEffect, useRef } from 'react';

const PALETTE = {
  Shopping: '#ff4500',
  Food: '#f59e0b',
  Bills: '#0284c7',
  Work: '#16a34a',
  Other: '#7c3aed',
};

export default function PhysicsCanvas({ transactions, theme }) {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: -1000, y: -1000 });

  const expenses = transactions.filter((t) => t.type === 'expense');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let animationFrameId;
    const dpr = window.devicePixelRatio || 1;

    const resize = () => {
      if (!canvas.parentElement) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    const total = expenses.reduce((sum, t) => sum + t.amount, 0);

    const grouped = Object.entries(
      expenses.reduce((acc, item) => {
        acc[item.category] = (acc[item.category] || 0) + item.amount;
        return acc;
      }, {})
    );

    const width = canvas.width / dpr;
    const height = canvas.height / dpr;

    const balls = grouped.map(([category, amount], i) => {
      const ratio = total > 0 ? amount / total : 0.2;
      const radius = Math.max(38, Math.min(95, 34 + ratio * 95));
      return {
        category,
        amount,
        percentage: total > 0 ? Math.round(ratio * 100) : 0,
        radius,
        x: width * 0.2 + ((i * 95) % (width * 0.6)),
        y: height * 0.3 + ((i * 40) % (height * 0.4)),
        vx: (Math.random() - 0.5) * 1.5,
        vy: (Math.random() - 0.5) * 1.5,
        color: PALETTE[category] || '#64748b',
      };
    });

    const gridStroke = theme === 'paper' ? 'rgba(20,20,20,0.05)' : 'rgba(255,255,255,0.04)';

    const render = () => {
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      ctx.clearRect(0, 0, w, h);

      ctx.strokeStyle = gridStroke;
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }

      for (let i = 0; i < balls.length; i++) {
        const b = balls[i];

        b.vx += (w / 2 - b.x) * 0.00035;
        b.vy += (h / 2 - b.y) * 0.00035;

        const dxMouse = b.x - mouseRef.current.x;
        const dyMouse = b.y - mouseRef.current.y;
        const distMouse = Math.hypot(dxMouse, dyMouse);
        if (distMouse < b.radius + 70 && distMouse > 0) {
          const force = (b.radius + 70 - distMouse) * 0.03;
          b.vx += (dxMouse / distMouse) * force;
          b.vy += (dyMouse / distMouse) * force;
        }

        for (let j = i + 1; j < balls.length; j++) {
          const b2 = balls[j];
          const dx = b2.x - b.x;
          const dy = b2.y - b.y;
          const dist = Math.hypot(dx, dy);
          const minDist = b.radius + b2.radius + 6;

          if (dist < minDist && dist > 0) {
            const overlap = (minDist - dist) * 0.5;
            const nx = dx / dist;
            const ny = dy / dist;

            b.x -= nx * overlap;
            b.y -= ny * overlap;
            b2.x += nx * overlap;
            b2.y += ny * overlap;

            b.vx -= nx * 0.25;
            b.vy -= ny * 0.25;
            b2.vx += nx * 0.25;
            b2.vy += ny * 0.25;
          }
        }

        b.vx *= 0.96;
        b.vy *= 0.96;
        b.x += b.vx;
        b.y += b.vy;

        if (b.x - b.radius < 8) { b.x = b.radius + 8; b.vx *= -0.7; }
        if (b.x + b.radius > w - 8) { b.x = w - b.radius - 8; b.vx *= -0.7; }
        if (b.y - b.radius < 8) { b.y = b.radius + 8; b.vy *= -0.7; }
        if (b.y + b.radius > h - 8) { b.y = h - b.radius - 8; b.vy *= -0.7; }

        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.fillText(b.category.toUpperCase(), b.x, b.y - 7);
        ctx.font = '500 11px "JetBrains Mono", monospace';
        ctx.fillText(`${b.percentage}%`, b.x, b.y + 9);
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
    };
  }, [transactions, theme]);

  const handleMouseMove = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    mouseRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  return (
    <section
      data-cursor={expenses.length > 0 ? 'PUSH' : 'EMPTY'}
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: 'var(--border-subtle)',
      }}
      className="bento-card relative mb-16 h-[290px] w-full overflow-hidden rounded-2xl border transition-colors duration-300"
    >
      <div
        style={{ color: 'var(--text-muted)' }}
        className="pointer-events-none absolute top-5 left-6 z-10 flex items-center gap-2 font-mono-tech text-[11px] tracking-[0.2em] uppercase"
      >
        <span style={{ backgroundColor: 'var(--accent)' }} className="h-1.5 w-1.5 rounded-full" />
        Where Your Money Goes {expenses.length > 0 && '— Move Mouse to Push Bubbles'}
      </div>

      {expenses.length === 0 && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">
          <p className="font-serif-editorial text-3xl sm:text-4xl tracking-tight opacity-75">
            Your spending bubbles will appear here
          </p>
          <p
            style={{ color: 'var(--text-muted)' }}
            className="font-mono-tech mt-2 text-xs tracking-wide"
          >
            Record an expense below to watch your categories come to life.
          </p>
        </div>
      )}

      <canvas
        ref={canvasRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => { mouseRef.current = { x: -1000, y: -1000 }; }}
        className="h-full w-full"
      />
    </section>
  );
}