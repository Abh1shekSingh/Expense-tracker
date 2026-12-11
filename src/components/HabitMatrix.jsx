import { Flame, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { formatMoney } from '../utils/currency';
import { sound } from '../utils/sound';
import Magnetic from './Magnetic';

function toISODateKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function HabitMatrix({
  transactions,
  zeroSpendDates,
  onStampZeroSpend,
  dailyAllowance,
  hasBudgetOrIncome,
  currency,
}) {
  const today = new Date();
  const todayKey = toISODateKey(today);

  // Map daily spending by ISO date key
  const dailySpendMap = {};
  transactions.forEach((tx) => {
    if (tx.type !== 'expense') return;
    if (tx.isoDate) {
      dailySpendMap[tx.isoDate] = (dailySpendMap[tx.isoDate] || 0) + tx.amount;
    } else if (tx.date) {
      const parsed = new Date(`${tx.date}, ${today.getFullYear()}`);
      if (!isNaN(parsed.getTime())) {
        const key = toISODateKey(parsed);
        dailySpendMap[key] = (dailySpendMap[key] || 0) + tx.amount;
      }
    }
  });

  const todaySpent = dailySpendMap[todayKey] || 0;
  const isTodayZeroStamped = zeroSpendDates.includes(todayKey) && todaySpent === 0;

  // Build last 30 days array (oldest -> newest)
  const days = Array.from({ length: 30 }).map((_, idx) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (29 - idx));
    const key = toISODateKey(d);
    const spent = dailySpendMap[key] || 0;
    const isZeroStamped = zeroSpendDates.includes(key) && spent === 0;

    // Over limit if:
    // 1) User has a budget/income cap and spent exceeds the daily allowance, OR
    // 2) User has $0 budget & $0 income (negative balance) and still spent money
    const isOverLimit =
      spent > 0 && (hasBudgetOrIncome ? spent > dailyAllowance : true);

    let status = 'idle';
    if (isZeroStamped) {
      status = 'zero';
    } else if (isOverLimit) {
      status = 'over';
    } else if (spent > 0) {
      status = 'safe';
    }

    return {
      key,
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      spent,
      status,
      isToday: key === todayKey,
    };
  });

  // Calculate consecutive disciplined streak
  let streak = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    const day = days[i];
    if (day.status === 'zero' || day.status === 'safe') {
      streak++;
    } else if (day.isToday && day.status === 'idle') {
      continue;
    } else {
      break;
    }
  }

  const getDotStyle = (status) => {
    if (status === 'zero') {
      return {
        backgroundColor: 'var(--positive)',
        borderColor: 'var(--positive)',
        color: '#ffffff',
      };
    }
    if (status === 'safe') {
      return {
        backgroundColor: 'color-mix(in srgb, var(--positive) 45%, transparent)',
        borderColor: 'var(--positive)',
      };
    }
    if (status === 'over') {
      return {
        backgroundColor: 'var(--accent)',
        borderColor: 'var(--accent)',
        color: 'var(--accent-text)',
      };
    }
    return {
      backgroundColor: 'transparent',
      borderColor: 'var(--border-subtle)',
    };
  };

  return (
    <section
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: 'var(--border-subtle)',
      }}
      className="bento-card mb-14 rounded-2xl border p-6 sm:p-7 transition-colors duration-300"
    >
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 font-mono-tech text-[11px] font-bold tracking-[0.2em] uppercase opacity-80">
            <Flame className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
            <span>30-Day Discipline Matrix</span>
          </div>
          <p
            style={{ color: 'var(--text-muted)' }}
            className="font-mono-tech mt-1 text-[11px]"
          >
            {streak > 0
              ? `${streak}-day active logging streak — keep the chain alive.`
              : 'Log an entry or stamp a Zero-Spend Day to start your streak.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {todaySpent === 0 ? (
            <Magnetic strength={0.2}>
              <button
                type="button"
                onClick={() => {
                  sound.print();
                  onStampZeroSpend(todayKey);
                }}
                disabled={isTodayZeroStamped}
                data-cursor={isTodayZeroStamped ? 'STAMPED' : 'ZERO SPEND'}
                style={
                  isTodayZeroStamped
                    ? {
                        backgroundColor: 'color-mix(in srgb, var(--positive) 15%, transparent)',
                        color: 'var(--positive)',
                        borderColor: 'var(--positive)',
                      }
                    : {
                        backgroundColor: 'var(--bg-elevated)',
                        color: 'var(--text-primary)',
                        borderColor: 'var(--border-subtle)',
                      }
                }
                className="inline-flex items-center gap-2 rounded-full border px-4 py-2 font-mono-tech text-[10px] font-bold uppercase tracking-widest shadow-sm transition hover:opacity-85 disabled:cursor-default"
              >
                {isTodayZeroStamped ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Zero-Spend Stamped
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5" style={{ color: 'var(--positive)' }} />
                    Stamp Zero-Spend Today
                  </>
                )}
              </button>
            </Magnetic>
          ) : (
            <div
              style={{
                backgroundColor:
                  hasBudgetOrIncome && todaySpent <= dailyAllowance
                    ? 'var(--bg-elevated)'
                    : 'color-mix(in srgb, var(--accent) 16%, transparent)',
                borderColor:
                  hasBudgetOrIncome && todaySpent <= dailyAllowance
                    ? 'var(--border-subtle)'
                    : 'var(--accent)',
                color:
                  hasBudgetOrIncome && todaySpent <= dailyAllowance
                    ? 'var(--text-primary)'
                    : 'var(--accent)',
              }}
              className="rounded-full border px-4 py-2 font-mono-tech text-[10px] font-bold uppercase tracking-wider"
            >
              Today: {currency.symbol}
              {formatMoney(todaySpent, currency)}
              {(!hasBudgetOrIncome || todaySpent > dailyAllowance) && ' (OVER LIMIT)'}
            </div>
          )}
        </div>
      </div>

      {/* 30-Day Hardware LED Dot Grid */}
      <div className="grid grid-cols-10 sm:grid-cols-15 md:grid-cols-30 gap-2">
        {days.map((day) => (
          <div
            key={day.key}
            title={`${day.label}: ${
              day.status === 'zero'
                ? 'Zero-Spend Day'
                : day.status === 'over'
                ? `${currency.symbol}${formatMoney(day.spent, currency)} spent (Over daily limit)`
                : day.spent > 0
                ? `${currency.symbol}${formatMoney(day.spent, currency)} spent (Within limit)`
                : 'No entries'
            }`}
            style={getDotStyle(day.status)}
            className={`group relative flex h-7 w-full items-center justify-center rounded-md border transition-transform hover:scale-110 ${
              day.isToday ? 'ring-2 ring-current ring-offset-1 ring-offset-transparent' : ''
            }`}
          >
            <span className="font-mono-tech text-[8px] font-bold opacity-75">
              {day.label.split(' ')[1]}
            </span>
          </div>
        ))}
      </div>

      {/* Legend */}
      <div
        style={{ color: 'var(--text-muted)' }}
        className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-current/10 pt-3 font-mono-tech text-[10px] uppercase tracking-wider"
      >
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span
              style={{ backgroundColor: 'var(--positive)' }}
              className="h-2.5 w-2.5 rounded-sm"
            />
            Zero-Spend
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              style={{
                backgroundColor: 'color-mix(in srgb, var(--positive) 45%, transparent)',
                borderColor: 'var(--positive)',
              }}
              className="h-2.5 w-2.5 rounded-sm border"
            />
            Within Daily Limit
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              style={{ backgroundColor: 'var(--accent)' }}
              className="h-2.5 w-2.5 rounded-sm"
            />
            Over Daily Limit
          </span>
        </div>

        <span>
          Streak: <strong style={{ color: 'var(--text-primary)' }}>{streak}d</strong>
        </span>
      </div>
    </section>
  );
}