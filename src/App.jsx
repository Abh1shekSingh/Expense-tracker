import { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowUpRight,
  ArrowDownLeft,
  Trash2,
  Sparkles,
  Volume2,
  VolumeX,
  ArrowUp,
  Wand2,
  RotateCcw,
  Download,
  Pencil,
  Repeat,
  Search,
  Check,
  X,
  Plus,
  Users,
} from 'lucide-react';
import SmoothScroll from './components/SmoothScroll';
import CustomCursor from './components/CustomCursor';
import Preloader from './components/Preloader';
import PhysicsCanvas from './components/PhysicsCanvas';
import HabitMatrix from './components/HabitMatrix';
import ReceiptPrinter from './components/ReceiptPrinter';
import Magnetic from './components/Magnetic';
import { CURRENCIES, formatMoney } from './utils/currency';
import { exportTransactionsToCSV } from './utils/parser';
import { sound } from './utils/sound';

gsap.registerPlugin(ScrollTrigger);

const SAMPLE_TRANSACTIONS = [
  { id: 1, title: 'Monthly Salary', amount: 3200, type: 'income', category: 'Work', isRecurring: true, date: 'Dec 10' },
  { id: 2, title: 'New Headphones', amount: 185, type: 'expense', category: 'Shopping', isRecurring: false, date: 'Dec 09' },
  { id: 3, title: 'Coffee & Lunch', amount: 18, type: 'expense', category: 'Food', isRecurring: false, date: 'Dec 08' },
  { id: 4, title: 'Internet & Phone Bill', amount: 42, type: 'expense', category: 'Bills', isRecurring: true, date: 'Dec 05' },
];

const THEMES = [
  { id: 'paper', name: 'Paper', swatch: '#ff3b00' },
  { id: 'obsidian', name: 'Obsidian', swatch: '#d4ff00' },
  { id: 'cobalt', name: 'Cobalt', swatch: '#38bdf8' },
];

const CATEGORIES = ['All', 'Food', 'Shopping', 'Bills', 'Work', 'Other'];

export default function App() {
  const containerRef = useRef(null);
  const balanceNumberRef = useRef(null);
  const dockRef = useRef(null);

  const [booted, setBooted] = useState(false);
  const [activeFilter, setActiveFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [muted, setMuted] = useState(false);
  const [editingBudget, setEditingBudget] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Inline transaction editing state
  const [editingTxId, setEditingTxId] = useState(null);
  const [editDraft, setEditDraft] = useState({
    title: '',
    amount: '',
    category: 'Other',
    type: 'expense',
  });

  const [monthlyBudget, setMonthlyBudget] = useState(() => {
    const saved = localStorage.getItem('expense_tracker_budget');
    return saved ? Number(saved) : 0;
  });

  const [zeroSpendDates, setZeroSpendDates] = useState(() => {
    const saved = localStorage.getItem('expense_tracker_zero_spend');
    return saved ? JSON.parse(saved) : [];
  });

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('expense_tracker_theme') || 'paper';
  });

  const [currencyCode, setCurrencyCode] = useState(() => {
    return localStorage.getItem('expense_tracker_currency') || 'USD';
  });

  const currency = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];

  const [transactions, setTransactions] = useState(() => {
    const saved = localStorage.getItem('simple_expense_tracker_v2');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('expense_tracker_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('expense_tracker_currency', currencyCode);
  }, [currencyCode]);

  useEffect(() => {
    localStorage.setItem('simple_expense_tracker_v2', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('expense_tracker_budget', String(monthlyBudget));
  }, [monthlyBudget]);

  useEffect(() => {
    localStorage.setItem('expense_tracker_zero_spend', JSON.stringify(zeroSpendDates));
  }, [zeroSpendDates]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    sound.setMuted(next);
    if (!next) sound.click();
  };

  const income = transactions
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);

  const expenses = transactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);

  const balance = income - expenses;
  const savingsRate = income > 0 ? Math.max(0, Math.min(100, Math.round(((income - expenses) / income) * 100))) : 0;

  const recurringItems = transactions.filter((t) => t.isRecurring && t.type === 'expense');

  // Calculate "Safe-to-Spend Today" based on custom budget OR total income
  const now = new Date();
  const totalDaysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysRemaining = Math.max(1, totalDaysInMonth - now.getDate() + 1);
  const activeCap = monthlyBudget > 0 ? monthlyBudget : income;
  const remainingPool = Math.max(0, activeCap - expenses);
  const dailySafeLimit = activeCap > 0 ? remainingPool / daysRemaining : 0;
  const baseDailyAllowance = activeCap > 0 ? activeCap / totalDaysInMonth : 0;

  // Combined Category + Search filtering
  const filteredTransactions = transactions.filter((t) => {
    const matchesCat = activeFilter === 'All' || t.category === activeFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q) ||
      String(t.amount).includes(q);
    return matchesCat && matchesQuery;
  });

  const handleCardMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
  };

  useGSAP(() => {
    if (!booted) return;

    const tl = gsap.timeline({
      delay: 0.15,
      defaults: { ease: 'power4.out' },
    });

    tl.to('.hero-stagger', {
      y: 0,
      opacity: 1,
      duration: 1.0,
      stagger: 0.09,
      clearProps: 'transform',
    }).to(
      '.bento-card',
      {
        y: 0,
        opacity: 1,
        duration: 0.85,
        stagger: 0.07,
        clearProps: 'transform',
      },
      '-=0.65'
    );

    gsap.to('.hero-balance-block', {
      yPercent: 22,
      scale: 0.94,
      opacity: 0.25,
      ease: 'none',
      scrollTrigger: {
        trigger: '.hero-section',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      },
    });

    gsap.to('.hero-watermark', {
      xPercent: -14,
      ease: 'none',
      scrollTrigger: {
        trigger: '.hero-section',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      },
    });

    gsap.set(dockRef.current, { y: 100, opacity: 0 });
    ScrollTrigger.create({
      trigger: '.hero-section',
      start: 'bottom 20%',
      onEnter: () => {
        gsap.to(dockRef.current, {
          y: 0,
          opacity: 1,
          duration: 0.55,
          ease: 'back.out(1.4)',
        });
      },
      onLeaveBack: () => {
        gsap.to(dockRef.current, {
          y: 100,
          opacity: 0,
          duration: 0.35,
          ease: 'power2.in',
        });
      },
    });

    const proxy = { skew: 0 };
    const skewSetter = gsap.quickSetter('.ledger-row', 'skewY', 'deg');
    const clamp = gsap.utils.clamp(-3.5, 3.5);

    ScrollTrigger.create({
      onUpdate: (self) => {
        const skew = clamp(self.getVelocity() / -380);
        if (Math.abs(skew) > Math.abs(proxy.skew)) {
          proxy.skew = skew;
          gsap.to(proxy, {
            skew: 0,
            duration: 0.8,
            ease: 'power3',
            overwrite: true,
            onUpdate: () => skewSetter(proxy.skew),
          });
        }
      },
    });
  }, { scope: containerRef, dependencies: [booted] });

  useGSAP(() => {
    if (!booted) return;

    const counter = { val: 0 };
    gsap.to(counter, {
      val: balance,
      delay: 0.15,
      duration: 1.1,
      ease: 'power3.out',
      onUpdate: () => {
        if (balanceNumberRef.current) {
          balanceNumberRef.current.textContent = formatMoney(counter.val, currency);
        }
      },
    });
  }, [balance, booted, currencyCode]);

  const handleAddTransaction = (newTx) => {
    setTransactions((prev) => [newTx, ...prev]);

    requestAnimationFrame(() => {
      gsap.from(`[data-tx-id="${newTx.id}"]`, {
        y: -25,
        opacity: 0,
        scale: 0.98,
        duration: 0.65,
        ease: 'power3.out',
      });
    });
  };

  const handleBulkAdd = (newItems) => {
    setTransactions((prev) => [...newItems, ...prev]);

    requestAnimationFrame(() => {
      gsap.from('.ledger-row', {
        y: -15,
        opacity: 0,
        duration: 0.5,
        stagger: 0.02,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    });
  };

  const startEditingRow = (tx) => {
    sound.click();
    setEditingTxId(tx.id);
    setEditDraft({
      title: tx.title,
      amount: String(tx.amount),
      category: tx.category,
      type: tx.type,
    });
  };

  const saveEditedRow = (id) => {
    const parsedAmt = parseFloat(editDraft.amount);
    if (!editDraft.title.trim() || isNaN(parsedAmt) || parsedAmt <= 0) return;

    sound.click();
    setTransactions((prev) =>
      prev.map((tx) =>
        tx.id === id
          ? {
              ...tx,
              title: editDraft.title.trim(),
              amount: Math.round(parsedAmt * 100) / 100,
              category: editDraft.category,
              type: editDraft.type,
            }
          : tx
      )
    );
    setEditingTxId(null);
  };

  const handleStampZeroSpend = (isoDateKey) => {
    setZeroSpendDates((prev) => (prev.includes(isoDateKey) ? prev : [...prev, isoDateKey]));
  };

  const handleLoadSample = () => {
    sound.print();
    setTransactions(SAMPLE_TRANSACTIONS);
  };

  const handleResetAll = () => {
    sound.trash();
    setTransactions([]);
    setZeroSpendDates([]);
    setActiveFilter('All');
    setSearchQuery('');
  };

  const handleDelete = (id) => {
    sound.trash();
    const rowEl = document.querySelector(`[data-tx-id="${id}"]`);
    if (rowEl) {
      gsap.to(rowEl, {
        x: 60,
        opacity: 0,
        height: 0,
        paddingTop: 0,
        paddingBottom: 0,
        duration: 0.4,
        ease: 'power3.inOut',
        onComplete: () => {
          setTransactions((prev) => prev.filter((t) => t.id !== id));
        },
      });
    } else {
      setTransactions((prev) => prev.filter((t) => t.id !== id));
    }
  };

  const scrollToTop = () => {
    sound.click();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const ringRadius = 34;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (savingsRate / 100) * ringCircumference;

  return (
    <SmoothScroll>
      <div className="film-grain" />
      <CustomCursor />
      <Preloader onComplete={() => setBooted(true)} />

      <div ref={containerRef} className="min-h-screen transition-colors duration-300">
        {/* Top Navigation Bar */}
        <header
          style={{
            backgroundColor: 'color-mix(in srgb, var(--bg-primary) 82%, transparent)',
            borderColor: 'var(--border-subtle)',
          }}
          className="fixed top-0 left-0 right-0 z-50 border-b backdrop-blur-xl transition-colors duration-300"
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
            <div className="flex items-center gap-3">
              <span
                style={{ backgroundColor: 'var(--accent)' }}
                className="h-2.5 w-2.5 rounded-full shadow-sm"
              />
              <span className="font-mono-tech text-xs font-bold tracking-[0.25em] uppercase">
                Expense Tracker
              </span>
              <span
                style={{ color: 'var(--text-muted)' }}
                className="hidden md:inline font-mono-tech text-[10px] tracking-widest uppercase"
              >
                // EDITION 26
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <Magnetic strength={0.25}>
                <button
                  onClick={toggleMute}
                  data-cursor={muted ? 'SOUND ON' : 'MUTE'}
                  aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-subtle)',
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-full border transition hover:opacity-80"
                >
                  {muted ? <VolumeX className="h-3.5 w-3.5 opacity-50" /> : <Volume2 className="h-3.5 w-3.5" />}
                </button>
              </Magnetic>

              <Magnetic strength={0.2}>
                <div
                  data-cursor="CURRENCY"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-subtle)',
                  }}
                  className="flex items-center rounded-full border px-3.5 py-1.5"
                >
                  <select
                    value={currencyCode}
                    onChange={(e) => {
                      sound.click();
                      setCurrencyCode(e.target.value);
                    }}
                    aria-label="Select currency"
                    style={{ backgroundColor: 'transparent', color: 'var(--text-primary)' }}
                    className="font-mono-tech text-[10px] font-bold uppercase tracking-wider focus:outline-none"
                  >
                    {CURRENCIES.map((c) => (
                      <option
                        key={c.code}
                        value={c.code}
                        style={{
                          backgroundColor: 'var(--bg-primary)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {c.symbol} {c.code}
                      </option>
                    ))}
                  </select>
                </div>
              </Magnetic>

              <div
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-subtle)',
                }}
                className="flex items-center gap-1 rounded-full border p-1"
              >
                {THEMES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      sound.click();
                      setTheme(t.id);
                    }}
                    data-cursor={t.name.toUpperCase()}
                    aria-label={`Switch to ${t.name} theme`}
                    style={
                      theme === t.id
                        ? { backgroundColor: 'var(--bg-elevated)', color: 'var(--text-primary)' }
                        : undefined
                    }
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1 font-mono-tech text-[10px] font-bold uppercase tracking-wider transition ${
                      theme === t.id ? 'shadow-sm opacity-100' : 'opacity-45 hover:opacity-85'
                    }`}
                  >
                    <span
                      style={{ backgroundColor: t.swatch }}
                      className="h-2 w-2 rounded-full"
                    />
                    <span className="hidden sm:inline">{t.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-6 pt-32 pb-36">
          {/* EDITORIAL HERO SECTION */}
          <section
            style={{ borderColor: 'var(--border-subtle)' }}
            className="hero-section relative mb-14 overflow-hidden border-b pb-16"
          >
            <div
              aria-hidden="true"
              className="hero-watermark pointer-events-none absolute -bottom-6 left-0 select-none font-serif-editorial text-[9rem] sm:text-[14rem] leading-none opacity-[0.035] whitespace-nowrap"
            >
              PERSONAL TREASURY
            </div>

            <div className="hero-balance-block relative z-10 flex flex-col justify-between gap-8 md:flex-row md:items-end">
              <div>
                <p
                  style={{ color: 'var(--accent)' }}
                  className="hero-stagger font-mono-tech mb-4 flex items-center gap-2 text-xs font-bold tracking-[0.22em] uppercase"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {transactions.length === 0
                    ? 'Welcome — Your Fresh Personal Ledger'
                    : 'Total Balance Left'}
                </p>
                <h1 className="hero-stagger font-serif-editorial tabular-nums text-7xl font-normal tracking-tight sm:text-8xl md:text-[9.5rem] leading-[0.92]">
                  <span className="italic opacity-30 mr-1.5">{currency.symbol}</span>
                  <span ref={balanceNumberRef}>{formatMoney(0, currency)}</span>
                </h1>
              </div>

              {/* SAFE-TO-SPEND DAILY GUARDRAIL CARD */}
              <div
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-subtle)',
                }}
                className="hero-stagger self-start md:self-end rounded-2xl border px-5 py-4 font-mono-tech text-xs min-w-[240px]"
              >
                <div className="flex items-center justify-between gap-6 mb-2">
                  <span style={{ color: 'var(--text-muted)' }} className="text-[10px] uppercase tracking-widest">
                    Safe to Spend / Day
                  </span>
                  <span style={{ color: 'var(--accent)' }} className="tabular-nums font-bold text-sm">
                    {currency.symbol}
                    {formatMoney(dailySafeLimit, currency)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-6 border-t border-current/10 pt-2">
                  <span style={{ color: 'var(--text-muted)' }} className="text-[10px] uppercase tracking-widest">
                    Monthly Goal
                  </span>

                  {editingBudget ? (
                    <input
                      type="number"
                      autoFocus
                      defaultValue={monthlyBudget || ''}
                      placeholder="Set cap"
                      onBlur={(e) => {
                        setMonthlyBudget(Math.max(0, Number(e.target.value) || 0));
                        setEditingBudget(false);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          setMonthlyBudget(Math.max(0, Number(e.currentTarget.value) || 0));
                          setEditingBudget(false);
                        }
                      }}
                      className="w-24 border-b border-current bg-transparent text-right font-bold focus:outline-none"
                    />
                  ) : (
                    <button
                      onClick={() => {
                        sound.click();
                        setEditingBudget(true);
                      }}
                      data-cursor="SET BUDGET"
                      className="inline-flex items-center gap-1.5 font-bold hover:opacity-75"
                    >
                      <span>
                        {monthlyBudget > 0
                          ? `${currency.symbol}${formatMoney(monthlyBudget, currency)}`
                          : 'Auto (Income)'}
                      </span>
                      <Pencil className="h-3 w-3 opacity-50" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* SPOTLIGHT SUMMARY CARDS */}
          <section className="mb-8 grid grid-cols-1 gap-5 md:grid-cols-12">
            <div
              onMouseMove={handleCardMouseMove}
              data-cursor="EARNED"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-subtle)',
              }}
              className="bento-card spotlight-card md:col-span-4 rounded-2xl border p-7 transition-colors duration-300"
            >
              <div className="mb-8 flex items-center justify-between">
                <span
                  style={{ color: 'var(--text-muted)' }}
                  className="font-mono-tech text-[11px] font-semibold tracking-[0.2em] uppercase"
                >
                  01 / Money Earned
                </span>
                <span
                  style={{ color: 'var(--positive)' }}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-current/10"
                >
                  <ArrowDownLeft className="h-4 w-4" />
                </span>
              </div>
              <p
                style={{ color: 'var(--positive)' }}
                className="font-mono-tech tabular-nums text-3xl font-semibold tracking-tight"
              >
                +{currency.symbol}
                {formatMoney(income, currency)}
              </p>
            </div>

            <div
              onMouseMove={handleCardMouseMove}
              data-cursor="SPENT"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-subtle)',
              }}
              className="bento-card spotlight-card md:col-span-4 rounded-2xl border p-7 transition-colors duration-300"
            >
              <div className="mb-8 flex items-center justify-between">
                <span
                  style={{ color: 'var(--text-muted)' }}
                  className="font-mono-tech text-[11px] font-semibold tracking-[0.2em] uppercase"
                >
                  02 / Money Spent
                </span>
                <span
                  style={{ color: 'var(--negative)' }}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-current/10"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
              <p
                style={{ color: 'var(--negative)' }}
                className="font-mono-tech tabular-nums text-3xl font-semibold tracking-tight"
              >
                -{currency.symbol}
                {formatMoney(expenses, currency)}
              </p>
            </div>

            <div
              data-cursor="SAVED"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-text)',
                borderColor: 'var(--border-subtle)',
              }}
              className="bento-card md:col-span-4 flex items-center justify-between rounded-2xl border p-7 shadow-lg transition-colors duration-300"
            >
              <div>
                <span className="font-mono-tech block text-[11px] font-bold tracking-[0.2em] uppercase opacity-75 mb-3">
                  03 / Money Saved
                </span>
                <p className="font-serif-editorial tabular-nums text-6xl font-normal tracking-tight leading-none">
                  {savingsRate}%
                </p>
              </div>

              <div className="relative flex h-20 w-20 items-center justify-center">
                <svg className="h-20 w-20 -rotate-90 transform">
                  <circle
                    cx="40"
                    cy="40"
                    r={ringRadius}
                    stroke="currentColor"
                    strokeWidth="5"
                    fill="transparent"
                    className="opacity-20"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r={ringRadius}
                    stroke="currentColor"
                    strokeWidth="5"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-700 ease-out"
                  />
                </svg>
                <span className="font-mono-tech absolute text-[10px] font-bold">GOAL</span>
              </div>
            </div>
          </section>

          {/* 30-DAY HABIT MATRIX & ZERO-SPEND STREAK */}
          <HabitMatrix
            transactions={transactions}
            zeroSpendDates={zeroSpendDates}
            onStampZeroSpend={handleStampZeroSpend}
            dailyAllowance={baseDailyAllowance}
            hasBudgetOrIncome={activeCap > 0}
            currency={currency}
          />

          {/* INTERACTIVE BUBBLE CHART */}
          <PhysicsCanvas transactions={transactions} theme={theme} />

          {/* WORKSPACE: RECEIPT PRINTER + SEARCHABLE & EDITABLE HISTORY */}
          <section className="relative grid grid-cols-1 gap-12 lg:grid-cols-12">
            {/* Desktop Sticky Receipt Printer */}
            <div className="hidden lg:block lg:col-span-5">
              <ReceiptPrinter
                onAdd={handleAddTransaction}
                onBulkAdd={handleBulkAdd}
                transactions={transactions}
                currency={currency}
              />
            </div>

            <div className="lg:col-span-7">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h2 className="font-mono-tech text-xs font-bold tracking-[0.2em] uppercase opacity-85">
                    Recent History ({filteredTransactions.length})
                  </h2>
                  {transactions.length > 0 && (
                    <>
                      <button
                        onClick={() => {
                          sound.click();
                          exportTransactionsToCSV(transactions, currency.code);
                        }}
                        data-cursor="EXPORT CSV"
                        style={{ color: 'var(--text-muted)' }}
                        className="inline-flex items-center gap-1 font-mono-tech text-[10px] uppercase tracking-wider hover:opacity-100 transition"
                      >
                        <Download className="h-3 w-3" /> CSV
                      </button>
                      <button
                        onClick={handleResetAll}
                        data-cursor="CLEAR ALL"
                        style={{ color: 'var(--text-muted)' }}
                        className="inline-flex items-center gap-1 font-mono-tech text-[10px] uppercase tracking-wider hover:text-rose-500 transition"
                      >
                        <RotateCcw className="h-3 w-3" /> Clear
                      </button>
                    </>
                  )}
                </div>

                {transactions.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => {
                          sound.click();
                          setActiveFilter(cat);
                        }}
                        data-cursor={cat.toUpperCase()}
                        style={
                          activeFilter === cat
                            ? {
                                backgroundColor: 'var(--accent)',
                                color: 'var(--accent-text)',
                              }
                            : {
                                backgroundColor: 'var(--bg-card)',
                                color: 'var(--text-muted)',
                              }
                        }
                        className="rounded-full px-3 py-1 font-mono-tech text-[10px] font-bold uppercase tracking-wider transition hover:opacity-90"
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* LIVE SEARCH INPUT */}
              {transactions.length > 0 && (
                <div
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-subtle)',
                  }}
                  className="mb-4 flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 font-mono-tech text-xs"
                >
                  <Search className="h-3.5 w-3.5 opacity-45" />
                  <input
                    type="text"
                    placeholder="Search history by title, category, or amount..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-transparent text-xs placeholder-current/35 focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="opacity-50 hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}

              {/* RECURRING BILLS RADAR */}
              {recurringItems.length > 0 && (
                <div
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-subtle)',
                  }}
                  className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 font-mono-tech text-[10px]"
                >
                  <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider opacity-75">
                    <Repeat className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                    Monthly Bills ({recurringItems.length})
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {recurringItems.slice(0, 3).map((bill) => (
                      <button
                        key={bill.id}
                        type="button"
                        onClick={() => {
                          sound.click();
                          handleAddTransaction({
                            ...bill,
                            id: Date.now(),
                            date: new Date().toLocaleDateString('en-US', {
                              month: 'short',
                              day: '2-digit',
                            }),
                          });
                        }}
                        data-cursor="LOG BILL"
                        className="rounded-full border border-current/20 px-2.5 py-1 font-bold hover:border-current/60 transition"
                      >
                        + {bill.title} ({currency.symbol}
                        {bill.amount})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {transactions.length === 0 ? (
                <div
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-subtle)',
                  }}
                  className="rounded-2xl border p-8 sm:p-10 text-center"
                >
                  <span
                    style={{
                      backgroundColor: 'var(--accent)',
                      color: 'var(--accent-text)',
                    }}
                    className="mx-auto mb-5 inline-flex h-11 w-11 items-center justify-center rounded-full shadow-md"
                  >
                    <Sparkles className="h-5 w-5" />
                  </span>

                  <h3 className="font-serif-editorial text-4xl sm:text-5xl tracking-tight mb-3">
                    Welcome to your personal ledger
                  </h3>

                  <p
                    style={{ color: 'var(--text-muted)' }}
                    className="mx-auto max-w-md text-sm leading-relaxed mb-7"
                  >
                    Tap <strong className="font-mono-tech">+ Log Entry</strong>, use a{' '}
                    <strong className="font-mono-tech">1-Tap Quick Log</strong> chip, or paste any copied bank/UPI alert to begin.
                  </p>

                  <Magnetic strength={0.2}>
                    <button
                      onClick={handleLoadSample}
                      data-cursor="DEMO DATA"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                      className="inline-flex items-center gap-2 rounded-full border px-5 py-2.5 font-mono-tech text-xs font-bold uppercase tracking-widest shadow-sm transition hover:opacity-85"
                    >
                      <Wand2 className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                      Try with Sample Data
                    </button>
                  </Magnetic>
                </div>
              ) : (
                <div
                  style={{ borderColor: 'var(--border-subtle)' }}
                  className="divide-y divide-current/10 border-t border-b"
                >
                  {filteredTransactions.length === 0 ? (
                    <p
                      style={{ color: 'var(--text-muted)' }}
                      className="py-14 text-center font-mono-tech text-xs uppercase tracking-widest"
                    >
                      No matching entries found
                    </p>
                  ) : (
                    filteredTransactions.map((tx, idx) => {
                      const isEditing = editingTxId === tx.id;

                      return (
                        <div
                          key={tx.id}
                          data-tx-id={tx.id}
                          onDoubleClick={() => !isEditing && startEditingRow(tx)}
                          className="ledger-row group flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-xl py-4 px-3 transition-all hover:bg-current/[0.035] will-change-transform"
                        >
                          {isEditing ? (
                            /* INLINE ROW EDITOR */
                            <div className="flex w-full flex-wrap items-center justify-between gap-3 font-mono-tech text-xs">
                              <div className="flex flex-1 flex-wrap items-center gap-2 min-w-[200px]">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditDraft((d) => ({
                                      ...d,
                                      type: d.type === 'expense' ? 'income' : 'expense',
                                    }))
                                  }
                                  style={{
                                    backgroundColor:
                                      editDraft.type === 'income'
                                        ? 'var(--positive)'
                                        : 'var(--accent)',
                                    color: '#ffffff',
                                  }}
                                  className="rounded-md px-2 py-1 text-[10px] font-bold uppercase"
                                >
                                  {editDraft.type === 'income' ? '+ Earned' : '- Spent'}
                                </button>

                                <input
                                  type="text"
                                  value={editDraft.title}
                                  onChange={(e) =>
                                    setEditDraft((d) => ({ ...d, title: e.target.value }))
                                  }
                                  onKeyDown={(e) => e.key === 'Enter' && saveEditedRow(tx.id)}
                                  className="min-w-[130px] flex-1 border-b border-current/40 bg-transparent py-1 font-semibold focus:outline-none"
                                />

                                <input
                                  type="number"
                                  step={currency.decimals === 0 ? '1' : '0.01'}
                                  value={editDraft.amount}
                                  onChange={(e) =>
                                    setEditDraft((d) => ({ ...d, amount: e.target.value }))
                                  }
                                  onKeyDown={(e) => e.key === 'Enter' && saveEditedRow(tx.id)}
                                  className="w-24 border-b border-current/40 bg-transparent py-1 text-right font-bold tabular-nums focus:outline-none"
                                />

                                <select
                                  value={editDraft.category}
                                  onChange={(e) =>
                                    setEditDraft((d) => ({ ...d, category: e.target.value }))
                                  }
                                  style={{
                                    backgroundColor: 'var(--bg-primary)',
                                    color: 'var(--text-primary)',
                                  }}
                                  className="rounded-md border border-current/20 px-2 py-1 text-[11px]"
                                >
                                  <option>Other</option>
                                  <option>Food</option>
                                  <option>Shopping</option>
                                  <option>Bills</option>
                                  <option>Work</option>
                                </select>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => saveEditedRow(tx.id)}
                                  style={{
                                    backgroundColor: 'var(--positive)',
                                    color: '#ffffff',
                                  }}
                                  className="rounded-lg p-1.5"
                                  title="Save changes"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingTxId(null)}
                                  className="rounded-lg bg-current/10 p-1.5 opacity-70 hover:opacity-100"
                                  title="Cancel"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          ) : (
                            /* STANDARD READ VIEW */
                            <>
                              <div className="flex items-center gap-4">
                                <span
                                  style={{ color: 'var(--text-muted)' }}
                                  className="font-mono-tech text-xs"
                                >
                                  {String(idx + 1).padStart(2, '0')}
                                </span>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <p className="font-medium text-base transition-transform duration-200 group-hover:translate-x-1">
                                      {tx.title}
                                    </p>
                                    {tx.isRecurring && (
                                      <span
                                        style={{ color: 'var(--accent)' }}
                                        title="Recurring Monthly"
                                        className="inline-flex items-center"
                                      >
                                        <Repeat className="h-3 w-3" />
                                      </span>
                                    )}
                                    {tx.isSplit && (
                                      <span
                                        style={{
                                          backgroundColor: 'color-mix(in srgb, var(--accent) 14%, transparent)',
                                          color: 'var(--accent)',
                                        }}
                                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono-tech text-[9px] font-bold uppercase"
                                      >
                                        <Users className="h-2.5 w-2.5" /> Split · Owed {currency.symbol}
                                        {formatMoney(tx.owedAmount || tx.amount, currency)}
                                      </span>
                                    )}
                                  </div>
                                  <div
                                    style={{ color: 'var(--text-muted)' }}
                                    className="font-mono-tech mt-1 flex items-center gap-2 text-[11px]"
                                  >
                                    <span>{tx.date}</span>
                                    <span>•</span>
                                    <span className="rounded-md bg-current/10 px-2 py-0.5 font-medium">
                                      {tx.category}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-3">
                                <span
                                  style={{
                                    color:
                                      tx.type === 'income'
                                        ? 'var(--positive)'
                                        : 'var(--text-primary)',
                                  }}
                                  className="font-mono-tech tabular-nums text-sm font-semibold mr-1"
                                >
                                  {tx.type === 'income' ? '+' : '-'}
                                  {currency.symbol}
                                  {formatMoney(tx.amount, currency)}
                                </span>

                                <button
                                  onClick={() => startEditingRow(tx)}
                                  data-cursor="EDIT"
                                  aria-label="Edit item"
                                  className="rounded-lg p-1.5 opacity-35 transition hover:bg-current/10 hover:opacity-100"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>

                                <button
                                  onClick={() => handleDelete(tx.id)}
                                  data-cursor="DELETE"
                                  aria-label="Delete item"
                                  className="rounded-lg p-1.5 opacity-35 transition hover:bg-rose-500/10 hover:opacity-100 hover:text-rose-500"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </section>
        </main>

        {/* MOBILE BOTTOM THUMB BAR (Visible on phones & tablets < lg) */}
        <div
          style={{
            backgroundColor: 'color-mix(in srgb, var(--bg-elevated) 92%, transparent)',
            borderColor: 'var(--border-subtle)',
          }}
          className="fixed bottom-4 left-4 right-4 z-40 flex lg:hidden items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 shadow-2xl backdrop-blur-xl"
        >
          <div className="font-mono-tech text-xs">
            <span style={{ color: 'var(--text-muted)' }} className="block text-[9px] uppercase">
              Balance Left
            </span>
            <span className="tabular-nums font-bold">
              {currency.symbol}
              {formatMoney(balance, currency)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.click();
              setMobileDrawerOpen(true);
            }}
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-text)',
            }}
            className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 font-mono-tech text-xs font-bold uppercase tracking-wider shadow-lg active:scale-95"
          >
            <Plus className="h-4 w-4" /> Log Entry
          </button>
        </div>

        {/* MOBILE BOTTOM DRAWER SHEET FOR RECEIPT PRINTER */}
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-[90] flex lg:hidden flex-col justify-end bg-black/50 backdrop-blur-xs">
            <div
              onClick={() => setMobileDrawerOpen(false)}
              className="flex-1"
            />
            <div
              style={{ backgroundColor: 'var(--bg-primary)' }}
              className="max-h-[90dvh] overflow-y-auto rounded-t-3xl p-4 pb-8 shadow-2xl"
            >
              <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-current opacity-20" />
              <ReceiptPrinter
                onAdd={handleAddTransaction}
                onBulkAdd={handleBulkAdd}
                transactions={transactions}
                currency={currency}
                isMobileDrawer={true}
                onCloseDrawer={() => setMobileDrawerOpen(false)}
                autoFocusQuick={true}
              />
            </div>
          </div>
        )}

        {/* DESKTOP SCROLL-TRIGGERED FLOATING TREASURY DOCK */}
        <div
          ref={dockRef}
          style={{
            backgroundColor: 'color-mix(in srgb, var(--bg-elevated) 88%, transparent)',
            borderColor: 'var(--border-subtle)',
          }}
          className="fixed bottom-6 left-1/2 z-40 hidden lg:flex -translate-x-1/2 items-center gap-5 rounded-full border px-5 py-2.5 shadow-2xl backdrop-blur-xl"
        >
          <div className="flex items-center gap-2 font-mono-tech text-xs">
            <span style={{ color: 'var(--text-muted)' }} className="text-[10px] uppercase">
              Balance
            </span>
            <span className="tabular-nums font-bold">
              {currency.symbol}
              {formatMoney(balance, currency)}
            </span>
          </div>

          <span className="h-3.5 w-[1px] bg-current opacity-15" />

          <div className="flex items-center gap-3 font-mono-tech text-[11px]">
            <span style={{ color: 'var(--positive)' }} className="tabular-nums font-semibold">
              +{currency.symbol}
              {formatMoney(income, currency)}
            </span>
            <span style={{ color: 'var(--negative)' }} className="tabular-nums font-semibold">
              -{currency.symbol}
              {formatMoney(expenses, currency)}
            </span>
          </div>

          <Magnetic strength={0.3}>
            <button
              onClick={scrollToTop}
              data-cursor="TOP"
              aria-label="Scroll to top"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-text)',
              }}
              className="flex h-7 w-7 items-center justify-center rounded-full shadow-sm transition-transform active:scale-90"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
          </Magnetic>
        </div>
      </div>
    </SmoothScroll>
  );
}