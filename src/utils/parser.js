const KEYWORD_MAP = {
  Food: [
    'food', 'coffee', 'lunch', 'dinner', 'breakfast', 'groceries', 'grocery', 'cafe',
    'pizza', 'burger', 'tea', 'snack', 'restaurant', 'swiggy', 'zomato', 'starbucks',
    'mcdonald', 'kfc', 'domino', 'uber eats', 'doordash', 'blinkit', 'zepto', 'instamart',
    'bigbasket', 'bakery', 'bar', 'pub', 'diner', 'chipotle', 'subway',
  ],
  Shopping: [
    'shopping', 'clothes', 'shoes', 'amazon', 'flipkart', 'myntra', 'ajio', 'headphones',
    'gear', 'book', 'watch', 'gift', 'electronics', 'apple', 'nike', 'zara', 'h&m',
    'ikea', 'target', 'walmart', 'best buy', 'decathlon', 'nykaa', 'meesho',
  ],
  Bills: [
    'bills', 'bill', 'rent', 'wifi', 'internet', 'phone', 'electricity', 'water',
    'netflix', 'spotify', 'subscription', 'emi', 'gas', 'airtel', 'jio', 'vi ',
    'broadband', 'insurance', 'utility', 'power', 'recharge', 'icloud', 'google one',
    'aws', 'openai', 'adobe', 'gym', 'fuel', 'petrol', 'shell', 'hpcl', 'bpcl', 'uber', 'ola',
  ],
  Work: [
    'work', 'salary', 'freelance', 'client', 'project', 'bonus', 'invoice', 'payout',
    'office', 'payroll', 'stipend', 'dividend', 'interest', 'upwork', 'fiverr', 'stripe',
  ],
};

export function detectCategory(text) {
  const lower = text.toLowerCase();
  for (const [category, words] of Object.entries(KEYWORD_MAP)) {
    if (words.some((w) => lower.includes(w))) {
      return category;
    }
  }
  return 'Other';
}

export function parseQuickEntry(rawInput) {
  const text = rawInput.trim();
  if (!text) return null;

  const isIncome =
    text.startsWith('+') ||
    /\b(salary|earned|income|freelance|client|bonus|payout|refund)\b/i.test(text);

  const amountMatch = text.match(/[+-]?\d[\d,]*(\.\d+)?/);
  if (!amountMatch) return null;

  const amount = parseFloat(amountMatch[0].replace(/,/g, ''));
  if (isNaN(amount) || amount <= 0) return null;

  const detectedCategory = detectCategory(text);

  let cleanedTitle = text
    .replace(amountMatch[0], '')
    .replace(/^[+-]\s*/, '')
    .replace(/\b(food|shopping|bills|work|other)\b$/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleanedTitle) {
    cleanedTitle = detectedCategory !== 'Other' ? detectedCategory : 'Quick Entry';
  }

  cleanedTitle = cleanedTitle.charAt(0).toUpperCase() + cleanedTitle.slice(1);

  return {
    title: cleanedTitle,
    amount,
    type: isIncome ? 'income' : 'expense',
    category: detectedCategory,
  };
}

// Parse a single CSV line respecting quoted commas (e.g., "1,250.00")
function splitCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function cleanAmount(raw) {
  if (!raw) return 0;
  // Handle accounting negatives like "(45.00)" or currency symbols
  const isParenNegative = /^\(.*\)$/.test(raw.trim());
  const numeric = parseFloat(raw.replace(/[^0-9.-]/g, ''));
  if (isNaN(numeric)) return 0;
  return isParenNegative ? -Math.abs(numeric) : numeric;
}

function formatShortDate(rawDate) {
  if (!rawDate) {
    return new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
  }
  const parsed = new Date(rawDate);
  if (!isNaN(parsed.getTime())) {
    return parsed.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
  }
  return rawDate.slice(0, 10);
}

// Clean noisy bank narration strings (e.g. "UPI/123456/SWIGGY/..." -> "Swiggy")
function cleanMerchantName(rawDesc) {
  if (!rawDesc) return 'Bank Entry';
  let cleaned = rawDesc
    .replace(/^(UPI|POS|IMPS|NEFT|RTGS|ACH|ECOM|CARD)[/-]/i, '')
    .replace(/\b\d{6,}\b/g, '') // Strip long reference numbers
    .replace(/[/*#_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) cleaned = rawDesc.trim();
  return cleaned.length > 42 ? cleaned.slice(0, 42).trim() + '…' : cleaned;
}

export function parseBankCSV(csvText) {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];

  // 1. Locate the header row
  let headerIdx = 0;
  for (let i = 0; i < Math.min(lines.length, 10); i++) {
    const lower = lines[i].toLowerCase();
    if (
      (lower.includes('date') || lower.includes('txn')) &&
      (lower.includes('desc') ||
        lower.includes('narration') ||
        lower.includes('particular') ||
        lower.includes('merchant') ||
        lower.includes('title') ||
        lower.includes('amount') ||
        lower.includes('debit'))
    ) {
      headerIdx = i;
      break;
    }
  }

  const headers = splitCSVLine(lines[headerIdx]).map((h) => h.toLowerCase());

  const dateCol = headers.findIndex((h) => h.includes('date'));
  const descCol = headers.findIndex(
    (h) =>
      h.includes('desc') ||
      h.includes('narration') ||
      h.includes('particular') ||
      h.includes('merchant') ||
      h.includes('memo') ||
      h.includes('title') ||
      h.includes('details')
  );
  // Avoid matching "closing balance" or "running balance" as the transaction amount
  const amountCol = headers.findIndex(
    (h) =>
      !h.includes('balance') &&
      (h === 'amount' || h.startsWith('amount') || h.includes('txn amount') || h.includes('value'))
  );
  const debitCol = headers.findIndex(
    (h) => h.includes('debit') || h.includes('withdrawal') || h === 'dr' || h.includes('spent')
  );
  const creditCol = headers.findIndex(
    (h) => h.includes('credit') || h.includes('deposit') || h === 'cr' || h.includes('earned')
  );
  const typeCol = headers.findIndex(
    (h) => h === 'type' || h.includes('dr/cr') || h.includes('transaction type')
  );
  const categoryCol = headers.findIndex((h) => h.includes('category') || h.includes('tag'));

  const imported = [];
  const baseTimestamp = Date.now();

  for (let i = headerIdx + 1; i < lines.length; i++) {
    const cols = splitCSVLine(lines[i]);
    if (cols.length < 2) continue;

    const rawDesc = descCol !== -1 ? cols[descCol] : cols[1] || '';
    if (!rawDesc || /opening balance|closing balance/i.test(rawDesc)) continue;

    let amount = 0;
    let type = 'expense';

    if (debitCol !== -1 || creditCol !== -1) {
      // Case A: Separate Debit & Credit columns
      const dr = debitCol !== -1 ? Math.abs(cleanAmount(cols[debitCol])) : 0;
      const cr = creditCol !== -1 ? Math.abs(cleanAmount(cols[creditCol])) : 0;
      if (cr > 0) {
        amount = cr;
        type = 'income';
      } else if (dr > 0) {
        amount = dr;
        type = 'expense';
      }
    } else if (amountCol !== -1) {
      // Case B: Single Amount column
      const rawAmtCell = cols[amountCol] || '';
      const val = cleanAmount(rawAmtCell);
      if (val === 0) continue;

      amount = Math.abs(val);

      if (typeCol !== -1) {
        const tStr = (cols[typeCol] || '').toLowerCase();
        if (tStr.includes('cr') || tStr.includes('inc') || tStr.includes('earned') || tStr.includes('dep')) {
          type = 'income';
        } else if (tStr.includes('dr') || tStr.includes('exp') || tStr.includes('spent') || tStr.includes('deb')) {
          type = 'expense';
        } else {
          type = val > 0 ? 'income' : 'expense';
        }
      } else if (/\bcr\b/i.test(rawAmtCell)) {
        type = 'income';
      } else if (/\bdr\b/i.test(rawAmtCell)) {
        type = 'expense';
      } else {
        // Standard sign rule: positive (+) = Money Earned, negative (-) = Money Spent
        type = val > 0 ? 'income' : 'expense';
      }
    }

    if (amount <= 0) continue;

    const title = cleanMerchantName(rawDesc);
    const csvCategory = categoryCol !== -1 ? cols[categoryCol]?.trim() : '';
    const validCategories = ['Food', 'Shopping', 'Bills', 'Work', 'Other'];
    const matchedCsvCat = validCategories.find(
      (c) => c.toLowerCase() === csvCategory.toLowerCase()
    );
    const category = matchedCsvCat || detectCategory(rawDesc);
    const date = formatShortDate(dateCol !== -1 ? cols[dateCol] : '');

    imported.push({
      id: baseTimestamp + i,
      title,
      amount: Math.round(amount * 100) / 100,
      type,
      category,
      date,
    });
  }

  return imported;
}

export function exportTransactionsToCSV(transactions, currencyCode) {
  const headers = ['Date', 'Title', 'Type', 'Category', `Amount (${currencyCode})`];
  const rows = transactions.map((tx) => [
    `"${tx.date}"`,
    `"${tx.title.replace(/"/g, '""')}"`,
    tx.type === 'income' ? 'Money Earned' : 'Money Spent',
    tx.category,
    tx.type === 'income' ? tx.amount : -tx.amount,
  ]);

  const csvContent =
    'data:text/csv;charset=utf-8,' +
    [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `expense-tracker-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function parseBankSMS(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;
  const text = rawText.trim();
  if (text.length < 10 || text.length > 600) return null;

  // Must resemble a financial/UPI/card alert
  const isFinancialAlert =
    /\b(debited|credited|paid|sent|received|spent|txn|upi|imps|neft|a\/c|acct|card|rs\.?|inr|\$|€|£|¥)\b/i.test(
      text
    );
  if (!isFinancialAlert) return null;

  // Extract currency-prefixed or amount-labeled value
  const amountMatch =
    text.match(/(?:rs\.?|inr|usd|eur|gbp|jpy|\$|€|£|¥)\s*([0-9,]+(?:\.[0-9]{1,2})?)/i) ||
    text.match(/\b(?:debited|credited|paid|spent|received|of|by)\s+(?:rs\.?|inr|\$|€|£|¥)?\s*([0-9,]+(?:\.[0-9]{1,2})?)/i);

  if (!amountMatch) return null;
  const amount = parseFloat(amountMatch[1].replace(/,/g, ''));
  if (isNaN(amount) || amount <= 0) return null;

  const isIncome = /\b(credited|received|deposited|refund|cashback)\b/i.test(text);

  // Extract merchant/payee after "to", "at", "from", "via", or "info:"
  let merchant = '';
  const merchantMatch = text.match(
    /\b(?:to|at|towards|merchant|payee|from)\s+([A-Za-z0-9 &._-]{2,32}?)(?=\s+(?:on|via|ref|upi|avbl|avl|bal|using|for|info|txnid)|[.,;]|$)/i
  );

  if (merchantMatch && merchantMatch[1]) {
    merchant = cleanMerchantName(merchantMatch[1]);
  } else {
    merchant = isIncome ? 'Bank Credit' : 'UPI / Card Payment';
  }

  return {
    title: merchant,
    amount,
    type: isIncome ? 'income' : 'expense',
    category: detectCategory(`${merchant} ${text}`),
  };
}