import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

const CATEGORY_STYLES = {
  Gear: { color: '#d4ff00', dot: 'bg-[#d4ff00]' },
  Dining: { color: '#fb7185', dot: 'bg-rose-400' },
  Software: { color: '#38bdf8', dot: 'bg-sky-400' },
  Work: { color: '#34d399', dot: 'bg-emerald-400' },
  General: { color: '#a78bfa', dot: 'bg-violet-400' },
};

export default function SpendingBreakdown({ transactions }) {
  const barContainerRef = useRef(null);

  const expenseItems = transactions.filter((t) => t.type === 'expense');
  const totalExpenses = expenseItems.reduce((sum, t) => sum + t.amount, 0);

  // Aggregate totals per category and sort largest to smallest
  const breakdown = Object.entries(
    expenseItems.reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + item.amount;
      return acc;
    }, {})
  )
    .map(([category, amount]) => ({
      category,
      amount,
      percentage: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0,
      style: CATEGORY_STYLES[category] || CATEGORY_STYLES.General,
    }))
    .sort((a, b) => b.amount - a.amount);

  useGSAP(
    () => {
      gsap.fromTo(
        '.breakdown-segment',
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 0.9,
          stagger: 0.06,
          ease: 'expo.out',
          transformOrigin: 'left center',
        }
      );
    },
    { scope: barContainerRef, dependencies: [transactions] }
  );

  return (
    <section
      ref={barContainerRef}
      className="bento-card mb-16 rounded-2xl border border-white/10 bg-[#111111] p-7"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono-tech text-xs tracking-[0.2em] uppercase text-white/50">
          Outflow Allocation
        </span>
        <span className="font-mono-tech text-xs text-white/40">
          {breakdown.length} Active {breakdown.length === 1 ? 'Category' : 'Categories'}
        </span>
      </div>

      {/* Horizontal Stacked Bar */}
      {totalExpenses === 0 ? (
        <div className="flex h-4 w-full items-center rounded-full bg-white/5 px-3">
          <span className="font-mono-tech text-[10px] text-white/30">NO OUTFLOW RECORDED</span>
        </div>
      ) : (
        <div className="flex h-4 w-full gap-1 overflow-hidden rounded-full bg-black p-0.5 border border-white/5">
          {breakdown.map((item) => (
            <div
              key={item.category}
              data-cursor={`${item.category} ${Math.round(item.percentage)}%`}
              style={{
                width: `${item.percentage}%`,
                backgroundColor: item.style.color,
              }}
              className="breakdown-segment h-full rounded-full transition-opacity hover:opacity-80"
            />
          ))}
        </div>
      )}

      {/* Editorial Legend */}
      {breakdown.length > 0 && (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
          {breakdown.map((item) => (
            <div
              key={item.category}
              className="flex items-center justify-between rounded-xl border border-white/5 bg-black/50 px-3.5 py-2.5"
            >
              <div className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${item.style.dot}`} />
                <span className="text-xs font-medium text-white/80">{item.category}</span>
              </div>
              <span className="font-mono-tech tabular-nums text-xs text-white/50">
                {Math.round(item.percentage)}%
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}