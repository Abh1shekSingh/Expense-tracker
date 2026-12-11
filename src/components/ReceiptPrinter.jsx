import { useState, useRef } from 'react';
import gsap from 'gsap';
import { Plus, Check } from 'lucide-react';
import { formatMoney } from '../utils/currency';
import { sound } from '../utils/sound';
import Magnetic from './Magnetic';

export default function ReceiptPrinter({ onAdd, currency }) {
  const overlayRef = useRef(null);
  const slotRef = useRef(null);
  const slipRef = useRef(null);
  const stampRef = useRef(null);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('expense');
  const [category, setCategory] = useState('Other');
  const [printedTx, setPrintedTx] = useState(null);
  const [isPrinting, setIsPrinting] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isPrinting || !title.trim() || !amount || Number(amount) <= 0) return;

    const newTx = {
      id: Date.now(),
      title: title.trim(),
      amount: parseFloat(amount),
      type,
      category,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
    };

    setIsPrinting(true);
    setPrintedTx(newTx);
    sound.print();

    onAdd(newTx);

    setTitle('');
    setAmount('');

    requestAnimationFrame(() => {
      if (!overlayRef.current || !slotRef.current || !slipRef.current || !stampRef.current) return;

      const tl = gsap.timeline({
        onComplete: () => {
          setPrintedTx(null);
          setIsPrinting(false);
        },
      });

      // 1. Dim background slightly & open the mechanical printer slot
      tl.fromTo(
        overlayRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.2, ease: 'power2.out' }
      )
        .fromTo(
          slotRef.current,
          { scaleX: 0, opacity: 0 },
          { scaleX: 1, opacity: 1, duration: 0.28, ease: 'expo.out' },
          '<'
        )
        // 2. Feed receipt paper downward out of the slit (12 steps over 0.48s to match audio)
        .fromTo(
          slipRef.current,
          { yPercent: -102, rotation: 0, x: 0, opacity: 1 },
          {
            yPercent: 0,
            duration: 0.48,
            ease: 'steps(12)',
          }
        )
        // 3. Slam ink stamp right as the POS confirmation beep hits
        .fromTo(
          stampRef.current,
          { scale: 2.4, opacity: 0, rotation: -22 },
          {
            scale: 1,
            opacity: 1,
            rotation: -7,
            duration: 0.22,
            ease: 'back.out(2.6)',
          },
          '+=0.08'
        )
        // 4. Pause briefly so you can read the printed receipt
        .to({}, { duration: 0.65 })
        // 5. Tear off sideways with realistic paper tilt
        .to(slipRef.current, {
          x: 140,
          y: 35,
          rotation: 11,
          opacity: 0,
          duration: 0.38,
          ease: 'power3.in',
        })
        // 6. Close slot & fade backdrop
        .to(
          slotRef.current,
          { scaleX: 0, opacity: 0, duration: 0.22, ease: 'power2.in' },
          '-=0.15'
        )
        .to(overlayRef.current, { opacity: 0, duration: 0.2 }, '<');
    });
  };

  return (
    <>
      {/* CENTER-SCREEN THERMAL PRINTER STAGE (Zero layout shift) */}
      {printedTx && (
        <div
          ref={overlayRef}
          className="pointer-events-none fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/35 px-4 backdrop-blur-[3px]"
        >
          <div className="w-full max-w-sm">
            {/* Mechanical Printer Slot Bar */}
            <div
              ref={slotRef}
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-subtle)',
              }}
              className="relative z-20 rounded-2xl border px-5 py-3.5 shadow-2xl"
            >
              <div className="mb-2 flex items-center justify-between font-mono-tech text-[10px] font-bold tracking-[0.2em] uppercase opacity-70">
                <span>THERMAL PRINTER</span>
                <span style={{ color: 'var(--accent)' }}>PRINTING SLIP...</span>
              </div>
              {/* The Dark Paper Exit Slit */}
              <div className="h-2.5 w-full rounded-full bg-black shadow-inner border border-white/10" />
            </div>

            {/* Masked Paper Feed Zone */}
            <div className="overflow-hidden px-3 pt-0 pb-10 -mt-1">
              <div
                ref={slipRef}
                style={{
                  backgroundColor: 'var(--bg-receipt)',
                  color: 'var(--text-receipt)',
                }}
                className="receipt-edge px-6 pt-6 pb-8 font-mono-tech shadow-[0_28px_60px_rgba(0,0,0,0.5)]"
              >
                <div className="mb-3 flex items-center justify-between border-b border-dashed border-current/25 pb-2.5 text-[10px] uppercase tracking-widest opacity-60">
                  <span>SLIP #{String(printedTx.id).slice(-5)}</span>
                  <span>{printedTx.date}</span>
                </div>

                <div className="my-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold uppercase tracking-wide">{printedTx.title}</p>
                    <p className="mt-1 text-[11px] opacity-65">Category: {printedTx.category}</p>
                  </div>
                  <p
                    style={{
                      color: printedTx.type === 'income' ? 'var(--positive)' : 'var(--accent)',
                    }}
                    className="tabular-nums text-lg font-bold"
                  >
                    {printedTx.type === 'income' ? '+' : '-'}
                    {currency.symbol}
                    {formatMoney(printedTx.amount, currency)}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-dashed border-current/25 pt-3">
                  <span className="text-[10px] uppercase tracking-widest opacity-60">
                    {printedTx.type === 'income' ? 'MONEY EARNED' : 'MONEY SPENT'}
                  </span>
                  <span
                    ref={stampRef}
                    style={{
                      borderColor: 'var(--accent)',
                      color: 'var(--accent)',
                    }}
                    className="inline-flex items-center gap-1 rounded border-2 px-2.5 py-0.5 text-[11px] font-extrabold tracking-widest uppercase"
                  >
                    <Check className="h-3.5 w-3.5" /> SAVED
                  </span>
                </div>

                <div className="mt-4 flex h-4 w-full items-center justify-between gap-[2px] opacity-25">
                  {Array.from({ length: 32 }).map((_, i) => (
                    <span
                      key={i}
                      style={{ width: i % 3 === 0 ? '3px' : '1px' }}
                      className="h-full bg-current"
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STATIC PRINTER INPUT COLUMN */}
      <div className="sticky top-28">
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-subtle)',
          }}
          className="rounded-t-2xl border px-6 pt-5 pb-4 transition-colors duration-300"
        >
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-current opacity-30" />
              <span className="h-2 w-2 rounded-full bg-current opacity-30" />
              <span className="font-mono-tech ml-1 text-[11px] font-semibold tracking-[0.2em] uppercase opacity-80">
                Add New Entry
              </span>
            </div>
            <span
              style={{ color: 'var(--accent)' }}
              className="flex items-center gap-1.5 font-mono-tech text-[10px] font-bold"
            >
              <span
                style={{ backgroundColor: 'var(--accent)' }}
                className="h-1.5 w-1.5 animate-pulse rounded-full"
              />
              {isPrinting ? 'PRINTING...' : 'ONLINE'}
            </span>
          </div>

          <div
            style={{ borderColor: 'var(--border-subtle)' }}
            className="h-3 w-full rounded-full bg-black/85 shadow-inner border"
          />
        </div>

        <form
          onSubmit={handleSubmit}
          style={{
            backgroundColor: 'var(--bg-receipt)',
            color: 'var(--text-receipt)',
          }}
          className="receipt-edge mx-3 -mt-1.5 px-6 pt-6 pb-8 shadow-2xl transition-colors duration-300"
        >
          <div className="mb-5 flex items-center justify-between border-b border-dashed border-current/25 pb-3 font-mono-tech text-[10px] uppercase tracking-widest opacity-60">
            <span>RECEIPT • {currency.code}</span>
            <span>
              {new Date().toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
          </div>

          <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl bg-current/10 p-1">
            <button
              type="button"
              data-cursor="SPENT"
              onClick={() => {
                sound.click();
                setType('expense');
              }}
              style={
                type === 'expense'
                  ? { backgroundColor: 'var(--text-receipt)', color: 'var(--bg-receipt)' }
                  : undefined
              }
              className={`font-mono-tech rounded-lg py-2 text-[11px] font-bold uppercase tracking-wider transition ${
                type !== 'expense' ? 'opacity-60 hover:opacity-100' : 'shadow-sm'
              }`}
            >
              - Money Spent
            </button>
            <button
              type="button"
              data-cursor="EARNED"
              onClick={() => {
                sound.click();
                setType('income');
              }}
              style={
                type === 'income'
                  ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }
                  : undefined
              }
              className={`font-mono-tech rounded-lg py-2 text-[11px] font-bold uppercase tracking-wider transition ${
                type !== 'income' ? 'opacity-60 hover:opacity-100' : 'shadow-sm'
              }`}
            >
              + Money Earned
            </button>
          </div>

          <div className="space-y-4 font-mono-tech">
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest opacity-55">
                What was it for?
              </label>
              <input
                type="text"
                data-cursor="WRITE"
                placeholder="e.g., Groceries or Salary"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full border-b border-current/30 bg-transparent py-2 text-xs font-semibold placeholder-current/35 focus:border-current focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest opacity-55">
                  How Much ({currency.symbol})
                </label>
                <input
                  type="number"
                  step={currency.decimals === 0 ? '1' : '0.01'}
                  data-cursor="AMOUNT"
                  placeholder={currency.decimals === 0 ? '0' : '0.00'}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="tabular-nums w-full border-b border-current/30 bg-transparent py-2 text-xs font-semibold placeholder-current/35 focus:border-current focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest opacity-55">
                  Category
                </label>
                <select
                  value={category}
                  data-cursor="PICK"
                  onChange={(e) => {
                    sound.click();
                    setCategory(e.target.value);
                  }}
                  style={{ backgroundColor: 'var(--bg-receipt)', color: 'var(--text-receipt)' }}
                  className="w-full border-b border-current/30 py-2 text-xs font-semibold focus:border-current focus:outline-none"
                >
                  <option>Other</option>
                  <option>Food</option>
                  <option>Shopping</option>
                  <option>Bills</option>
                  <option>Work</option>
                </select>
              </div>
            </div>

            <div className="border-t border-dashed border-current/25 pt-4">
              <div className="mb-4 flex items-center justify-between text-xs font-bold">
                <span className="opacity-70">AMOUNT TO ADD</span>
                <span className="tabular-nums text-sm">
                  {type === 'income' ? '+' : '-'}
                  {currency.symbol}
                  {formatMoney(amount, currency)}
                </span>
              </div>

              <Magnetic strength={0.18}>
                <button
                  type="submit"
                  disabled={isPrinting}
                  data-cursor="PRINT"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-text)',
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-xs font-bold tracking-[0.2em] uppercase shadow-lg transition-transform active:scale-[0.97] disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" /> {isPrinting ? 'Printing...' : 'Add to List'}
                </button>
              </Magnetic>

              <div className="mt-5 flex h-5 w-full items-center justify-between gap-[2px] opacity-25">
                {Array.from({ length: 34 }).map((_, i) => (
                  <span
                    key={i}
                    style={{ width: i % 3 === 0 ? '3px' : '1px' }}
                    className="h-full bg-current"
                  />
                ))}
              </div>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}