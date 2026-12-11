import { useState, useRef } from 'react';
import gsap from 'gsap';
import { Plus, Check, Zap, FileSpreadsheet, UploadCloud, Receipt } from 'lucide-react';
import { formatMoney } from '../utils/currency';
import { parseQuickEntry, parseBankCSV } from '../utils/parser';
import { sound } from '../utils/sound';
import Magnetic from './Magnetic';

export default function ReceiptPrinter({ onAdd, onBulkAdd, currency }) {
  const overlayRef = useRef(null);
  const slotRef = useRef(null);
  const slipRef = useRef(null);
  const stampRef = useRef(null);
  const formCardRef = useRef(null);
  const fileInputRef = useRef(null);

  const [quickText, setQuickText] = useState('');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('expense');
  const [category, setCategory] = useState('Other');

  // Toggle for full center-screen receipt animation (defaults to false for fast daily logging)
  const [showFullReceipt, setShowFullReceipt] = useState(() => {
    return localStorage.getItem('expense_tracker_print_slip') === 'true';
  });

  const [printedData, setPrintedData] = useState(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [importError, setImportError] = useState('');

  const toggleReceiptMode = () => {
    const next = !showFullReceipt;
    setShowFullReceipt(next);
    localStorage.setItem('expense_tracker_print_slip', String(next));
    sound.click();
  };

  // Fast, non-blocking tactile recoil on the input receipt card
  const runQuickRecoil = () => {
    sound.click();
    if (!formCardRef.current) return;
    gsap.fromTo(
      formCardRef.current,
      { y: 14 },
      { y: 0, duration: 0.45, ease: 'elastic.out(1, 0.55)' }
    );
  };

  // Full thermal printer stage animation (used when Slip toggle is ON or on CSV batch import)
  const runReceiptAnimation = (displayPayload) => {
    setIsPrinting(true);
    setPrintedData(displayPayload);
    sound.print();

    requestAnimationFrame(() => {
      if (!overlayRef.current || !slotRef.current || !slipRef.current || !stampRef.current) return;

      const tl = gsap.timeline({
        onComplete: () => {
          setPrintedData(null);
          setIsPrinting(false);
        },
      });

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
        .fromTo(
          slipRef.current,
          { yPercent: -102, rotation: 0, x: 0, opacity: 1 },
          {
            yPercent: 0,
            duration: 0.48,
            ease: 'steps(12)',
          }
        )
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
        .to({}, { duration: displayPayload.isBatch ? 0.95 : 0.65 })
        .to(slipRef.current, {
          x: 140,
          y: 35,
          rotation: 11,
          opacity: 0,
          duration: 0.38,
          ease: 'power3.in',
        })
        .to(
          slotRef.current,
          { scaleX: 0, opacity: 0, duration: 0.22, ease: 'power2.in' },
          '-=0.15'
        )
        .to(overlayRef.current, { opacity: 0, duration: 0.2 }, '<');
    });
  };

  const triggerSingleAdd = (newTx) => {
    onAdd(newTx);
    setQuickText('');
    setTitle('');
    setAmount('');

    if (showFullReceipt) {
      runReceiptAnimation({ isBatch: false, tx: newTx });
    } else {
      runQuickRecoil();
    }
  };

  const handleCSVFile = (file) => {
    if (!file) return;
    setImportError('');

    if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
      setImportError('Please drop a valid .CSV bank statement file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result;
      if (typeof text !== 'string') return;

      const parsedItems = parseBankCSV(text);
      if (parsedItems.length === 0) {
        setImportError('No valid transactions found in that CSV.');
        return;
      }

      onBulkAdd(parsedItems);

      const totalNet = parsedItems.reduce(
        (acc, item) => (item.type === 'income' ? acc + item.amount : acc - item.amount),
        0
      );

      // Always celebrate batch CSV imports with the summary slip
      runReceiptAnimation({
        isBatch: true,
        count: parsedItems.length,
        fileName: file.name,
        netAmount: totalNet,
      });
    };
    reader.readAsText(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDraggingOver) setIsDraggingOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDraggingOver(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    const file = e.dataTransfer.files?.[0];
    handleCSVFile(file);
  };

  const handleQuickChange = (val) => {
    setQuickText(val);
    const parsed = parseQuickEntry(val);
    if (parsed) {
      setTitle(parsed.title);
      setAmount(String(parsed.amount));
      setType(parsed.type);
      setCategory(parsed.category);
    }
  };

  const handleQuickKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const parsed = parseQuickEntry(quickText);
      if (!parsed || isPrinting) return;

      triggerSingleAdd({
        id: Date.now(),
        ...parsed,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
      });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isPrinting || !title.trim() || !amount || Number(amount) <= 0) return;

    triggerSingleAdd({
      id: Date.now(),
      title: title.trim(),
      amount: parseFloat(amount),
      type,
      category,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
    });
  };

  return (
    <>
      {/* CENTER-SCREEN THERMAL PRINTER STAGE (Only on Batch CSV or when Slip toggle is ON) */}
      {printedData && (
        <div
          ref={overlayRef}
          className="pointer-events-none fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/35 px-4 backdrop-blur-[3px]"
        >
          <div className="w-full max-w-sm">
            <div
              ref={slotRef}
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-subtle)',
              }}
              className="relative z-20 rounded-2xl border px-5 py-3.5 shadow-2xl"
            >
              <div className="mb-2 flex items-center justify-between font-mono-tech text-[10px] font-bold tracking-[0.2em] uppercase opacity-70">
                <span>{printedData.isBatch ? 'BATCH CSV IMPORTER' : 'THERMAL PRINTER'}</span>
                <span style={{ color: 'var(--accent)' }}>PRINTING SLIP...</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-black shadow-inner border border-white/10" />
            </div>

            <div className="overflow-hidden px-3 pt-0 pb-10 -mt-1">
              <div
                ref={slipRef}
                style={{
                  backgroundColor: 'var(--bg-receipt)',
                  color: 'var(--text-receipt)',
                }}
                className="receipt-edge px-6 pt-6 pb-8 font-mono-tech shadow-[0_28px_60px_rgba(0,0,0,0.5)]"
              >
                {printedData.isBatch ? (
                  <>
                    <div className="mb-3 flex items-center justify-between border-b border-dashed border-current/25 pb-2.5 text-[10px] uppercase tracking-widest opacity-60">
                      <span>STATEMENT IMPORT</span>
                      <span>CSV BATCH</span>
                    </div>

                    <div className="my-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-bold uppercase tracking-wide">
                          {printedData.count} Entries Imported
                        </p>
                        <p className="mt-1 text-[11px] opacity-65 truncate max-w-[180px]">
                          {printedData.fileName}
                        </p>
                      </div>
                      <p
                        style={{
                          color: printedData.netAmount >= 0 ? 'var(--positive)' : 'var(--accent)',
                        }}
                        className="tabular-nums text-base font-bold"
                      >
                        {printedData.netAmount >= 0 ? '+' : '-'}
                        {currency.symbol}
                        {formatMoney(Math.abs(printedData.netAmount), currency)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-dashed border-current/25 pt-3">
                      <span className="text-[10px] uppercase tracking-widest opacity-60">
                        AUTO-CATEGORIZED
                      </span>
                      <span
                        ref={stampRef}
                        style={{
                          borderColor: 'var(--accent)',
                          color: 'var(--accent)',
                        }}
                        className="inline-flex items-center gap-1 rounded border-2 px-2.5 py-0.5 text-[11px] font-extrabold tracking-widest uppercase"
                      >
                        <Check className="h-3.5 w-3.5" /> IMPORTED
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="mb-3 flex items-center justify-between border-b border-dashed border-current/25 pb-2.5 text-[10px] uppercase tracking-widest opacity-60">
                      <span>SLIP #{String(printedData.tx.id).slice(-5)}</span>
                      <span>{printedData.tx.date}</span>
                    </div>

                    <div className="my-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-bold uppercase tracking-wide">
                          {printedData.tx.title}
                        </p>
                        <p className="mt-1 text-[11px] opacity-65">
                          Category: {printedData.tx.category}
                        </p>
                      </div>
                      <p
                        style={{
                          color:
                            printedData.tx.type === 'income'
                              ? 'var(--positive)'
                              : 'var(--accent)',
                        }}
                        className="tabular-nums text-lg font-bold"
                      >
                        {printedData.tx.type === 'income' ? '+' : '-'}
                        {currency.symbol}
                        {formatMoney(printedData.tx.amount, currency)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-dashed border-current/25 pt-3">
                      <span className="text-[10px] uppercase tracking-widest opacity-60">
                        {printedData.tx.type === 'income' ? 'MONEY EARNED' : 'MONEY SPENT'}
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
                  </>
                )}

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

      {/* DRAG-AND-DROP RECEIPT PRINTER COLUMN */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className="sticky top-28 relative"
      >
        {isDraggingOver && (
          <div
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-text)',
            }}
            className="pointer-events-none absolute inset-0 z-40 flex flex-col items-center justify-center rounded-2xl p-6 text-center shadow-2xl"
          >
            <UploadCloud className="mb-3 h-10 w-10 animate-bounce" />
            <p className="font-mono-tech text-xs font-extrabold tracking-[0.2em] uppercase">
              Drop Bank CSV Statement
            </p>
            <p className="mt-1.5 font-mono-tech text-[11px] opacity-80">
              Auto-imports & categorizes all rows
            </p>
          </div>
        )}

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

            {/* Print Slip Mode Toggle */}
            <button
              type="button"
              onClick={toggleReceiptMode}
              data-cursor={showFullReceipt ? 'SLIP: ON' : 'SLIP: OFF'}
              style={
                showFullReceipt
                  ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }
                  : { backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)' }
              }
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono-tech text-[9px] font-bold uppercase tracking-widest transition"
              title="Toggle full receipt pop-up animation"
            >
              <Receipt className="h-3 w-3" />
              <span>Slip: {showFullReceipt ? 'On' : 'Off'}</span>
            </button>
          </div>

          <div
            style={{ borderColor: 'var(--border-subtle)' }}
            className="h-3 w-full rounded-full bg-black/85 shadow-inner border"
          />
        </div>

        <form
          ref={formCardRef}
          onSubmit={handleSubmit}
          style={{
            backgroundColor: 'var(--bg-receipt)',
            color: 'var(--text-receipt)',
          }}
          className="receipt-edge mx-3 -mt-1.5 px-6 pt-6 pb-8 shadow-2xl transition-colors duration-300"
        >
          {/* CSV STATEMENT DROP / UPLOAD STRIP */}
          <div className="mb-4">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                handleCSVFile(e.target.files?.[0]);
                e.target.value = '';
              }}
              className="hidden"
            />
            <button
              type="button"
              data-cursor="IMPORT CSV"
              onClick={() => {
                sound.click();
                fileInputRef.current?.click();
              }}
              className="flex w-full items-center justify-between rounded-xl border border-dashed border-current/30 px-3.5 py-2.5 font-mono-tech text-[10px] uppercase tracking-wider transition hover:border-current/70 hover:bg-current/[0.04]"
            >
              <span className="flex items-center gap-2 font-bold">
                <FileSpreadsheet className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                Drop Bank CSV Here
              </span>
              <span className="opacity-55">OR BROWSE</span>
            </button>
            {importError && (
              <p className="mt-1.5 font-mono-tech text-[10px] font-semibold text-rose-500">
                {importError}
              </p>
            )}
          </div>

          {/* SMART 1-LINE QUICK ENTRY BAR */}
          <div className="mb-5 rounded-xl border border-current/20 bg-current/[0.06] p-3">
            <label className="mb-1.5 flex items-center justify-between font-mono-tech text-[9px] font-bold uppercase tracking-widest opacity-65">
              <span className="flex items-center gap-1">
                <Zap className="h-3 w-3" style={{ color: 'var(--accent)' }} />
                Fast Type (Press Enter)
              </span>
              <span>AUTO-DETECT</span>
            </label>
            <input
              type="text"
              data-cursor="QUICK TYPE"
              placeholder='Try: "Coffee 18 food" or "+Salary 3000"'
              value={quickText}
              onChange={(e) => handleQuickChange(e.target.value)}
              onKeyDown={handleQuickKeyDown}
              className="w-full bg-transparent font-mono-tech text-xs font-semibold placeholder-current/35 focus:outline-none"
            />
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
                  data-cursor="ADD"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-text)',
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-xs font-bold tracking-[0.2em] uppercase shadow-lg transition-transform active:scale-[0.97] disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" /> Add to List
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