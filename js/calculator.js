/**
 * DompetKu — 50/30/20 Calculator & Financial Analytics (Pure Functions)
 *
 * Rules:
 * - All monetary values are stored and calculated as integer Rupiah (no floats).
 * - Remainder from integer division during income splitting is assigned to `needs`,
 *   guaranteeing `needs + wants + savings === income` at all times.
 * - Pot balance = total allocated income - total pot expenses (for Savings, minus target deposits).
 */

import { clamp, formatMonthYearID, getLastNMonthKeys } from './utils.js';

/** @typedef {'needs' | 'wants' | 'savings'} PotKey */

export const POT_META = {
  needs: {
    key: 'needs',
    name: 'Needs (Kebutuhan)',
    shortName: 'Needs',
    description: 'Makan, transport, tagihan, sewa/kos, kesehatan',
    color: '#4F7CFF',
    gradientEnd: '#6CA0FF'
  },
  wants: {
    key: 'wants',
    name: 'Wants (Keinginan)',
    shortName: 'Wants',
    description: 'Hiburan, nongkrong, belanja, hobi, streaming',
    color: '#FF5E8A',
    gradientEnd: '#FF8A5B'
  },
  savings: {
    key: 'savings',
    name: 'Savings (Tabungan)',
    shortName: 'Savings',
    description: 'Tabungan, dana darurat, investasi & target',
    color: '#14C38E',
    gradientEnd: '#5BE3B0'
  }
};

export const RATIO_PRESETS = [
  { id: '50/30/20', label: '50 / 30 / 20 (Seimbang)', needs: 50, wants: 30, savings: 20 },
  { id: '60/20/20', label: '60 / 20 / 20 (Kebutuhan Tinggi)', needs: 60, wants: 20, savings: 20 },
  { id: '70/20/10', label: '70 / 20 / 10 (Ekstra Hemat)', needs: 70, wants: 20, savings: 10 }
];

export const INCOME_SOURCES = [
  { id: 'Gaji', label: 'Gaji', icon: 'briefcase' },
  { id: 'Freelance', label: 'Freelance', icon: 'laptop' },
  { id: 'Bonus', label: 'Bonus', icon: 'sparkles' },
  { id: 'Usaha', label: 'Usaha', icon: 'store' },
  { id: 'Lainnya', label: 'Lainnya', icon: 'wallet' }
];

export const EXPENSE_CATEGORIES = {
  needs: [
    { id: 'Makan & Minum', label: 'Makan & Minum', icon: 'utensils' },
    { id: 'Transportasi', label: 'Transportasi', icon: 'car' },
    { id: 'Listrik & Air', label: 'Listrik & Air', icon: 'zap' },
    { id: 'Sewa / Kos', label: 'Sewa / Kos', icon: 'home' },
    { id: 'Cicilan', label: 'Cicilan', icon: 'credit-card' },
    { id: 'Pulsa & Internet', label: 'Pulsa & Internet', icon: 'wifi' },
    { id: 'Kesehatan', label: 'Kesehatan', icon: 'heart-pulse' },
    { id: 'Kebutuhan Lain', label: 'Kebutuhan Lain', icon: 'package' }
  ],
  wants: [
    { id: 'Hiburan', label: 'Hiburan', icon: 'film' },
    { id: 'Nongkrong', label: 'Nongkrong', icon: 'coffee' },
    { id: 'Belanja', label: 'Belanja', icon: 'shopping-bag' },
    { id: 'Hobi', label: 'Hobi', icon: 'gamepad' },
    { id: 'Streaming', label: 'Streaming', icon: 'tv' },
    { id: 'Jajan', label: 'Jajan', icon: 'cookie' },
    { id: 'Liburan', label: 'Liburan', icon: 'plane' },
    { id: 'Keinginan Lain', label: 'Keinginan Lain', icon: 'gift' }
  ]
};

/**
 * Validate that a ratio configuration contains integer percentages summing to 100.
 * @param {{ needs: number, wants: number, savings: number }} ratios
 * @returns {{ valid: boolean, total: number, error: string | null }}
 */
export function validateRatios(ratios) {
  const needs = Math.round(Number(ratios?.needs) || 0);
  const wants = Math.round(Number(ratios?.wants) || 0);
  const savings = Math.round(Number(ratios?.savings) || 0);
  const total = needs + wants + savings;

  if (needs < 0 || wants < 0 || savings < 0) {
    return { valid: false, total, error: 'Persentase tiap pos tidak boleh kurang dari 0%.' };
  }
  if (total !== 100) {
    const diff = total - 100;
    const msg = diff > 0
      ? `Total persentase kelebihan ${diff}% (saat ini ${total}%).`
      : `Total persentase kurang ${Math.abs(diff)}% (saat ini ${total}%).`;
    return { valid: false, total, error: msg };
  }
  return { valid: true, total: 100, error: null };
}

/**
 * Split an integer income amount across Needs, Wants, and Savings using active ratios.
 * Any rounding remainder goes to Needs so `needs + wants + savings === income`.
 * @param {number} incomeAmount
 * @param {{ needs: number, wants: number, savings: number }} ratios
 * @returns {{ needs: number, wants: number, savings: number }}
 */
export function calculateSplit(incomeAmount, ratios) {
  const income = Math.max(0, Math.round(Number(incomeAmount) || 0));
  const check = validateRatios(ratios);
  const safeRatios = check.valid
    ? { needs: Math.round(ratios.needs), wants: Math.round(ratios.wants), savings: Math.round(ratios.savings) }
    : { needs: 50, wants: 30, savings: 20 };

  if (income === 0) {
    return { needs: 0, wants: 0, savings: 0 };
  }

  const wants = Math.floor((income * safeRatios.wants) / 100);
  const savings = Math.floor((income * safeRatios.savings) / 100);
  const needs = income - wants - savings;

  return { needs, wants, savings };
}

/**
 * Determine status color tier based on usage percentage and remaining balance.
 * Green: <70%, Yellow: 70–90%, Red: >90% or negative balance.
 * @param {number} usagePercent
 * @param {number} balance
 * @returns {'safe' | 'warn' | 'danger'}
 */
export function getIndicatorStatus(usagePercent, balance) {
  if (balance < 0 || usagePercent > 90) return 'danger';
  if (usagePercent >= 70) return 'warn';
  return 'safe';
}

/**
 * Filter records by `YYYY-MM` period key or `'all'`.
 * @template {{ date: string }} T
 * @param {T[]} items
 * @param {string} periodKey
 * @returns {T[]}
 */
export function filterByPeriod(items, periodKey) {
  if (!Array.isArray(items)) return [];
  if (!periodKey || periodKey === 'all') return items;
  return items.filter((item) => typeof item.date === 'string' && item.date.startsWith(periodKey));
}

/**
 * Calculate comprehensive financial summary for the selected period.
 * @param {Array<object>} transactions
 * @param {Array<object>} savingsDeposits
 * @param {string} periodKey
 * @param {{ needs: number, wants: number, savings: number }} fallbackRatios
 * @returns {{
 *   periodKey: string,
 *   totalIncome: number,
 *   totalExpense: number,
 *   totalDepositedToTargets: number,
 *   totalBalance: number,
 *   netCashflow: number,
 *   txCount: number,
 *   pots: Record<PotKey, {
 *     key: PotKey,
 *     allocated: number,
 *     spent: number,
 *     balance: number,
 *     usagePercent: number,
 *     status: 'safe' | 'warn' | 'danger'
 *   }>
 * }}
 */
export function calculateSummary(transactions, savingsDeposits, periodKey, fallbackRatios) {
  const periodTx = filterByPeriod(transactions, periodKey);
  const periodDeposits = filterByPeriod(savingsDeposits, periodKey);

  let totalIncome = 0;
  let totalExpense = 0;
  const allocated = { needs: 0, wants: 0, savings: 0 };
  const spent = { needs: 0, wants: 0, savings: 0 };

  for (const tx of periodTx) {
    const amount = Math.max(0, Math.round(Number(tx.amount) || 0));
    if (tx.type === 'income') {
      totalIncome += amount;
      const split = tx.allocation || calculateSplit(amount, tx.ratios || fallbackRatios);
      allocated.needs += Math.round(Number(split.needs) || 0);
      allocated.wants += Math.round(Number(split.wants) || 0);
      allocated.savings += Math.round(Number(split.savings) || 0);
    } else if (tx.type === 'expense') {
      totalExpense += amount;
      if (tx.pot === 'needs' || tx.pot === 'wants') {
        spent[tx.pot] += amount;
      }
    }
  }

  let totalDepositedToTargets = 0;
  for (const dep of periodDeposits) {
    const depAmount = Math.max(0, Math.round(Number(dep.amount) || 0));
    totalDepositedToTargets += depAmount;
    spent.savings += depAmount;
  }

  /** @type {Record<PotKey, any>} */
  const pots = {};
  for (const key of /** @type {PotKey[]} */ (['needs', 'wants', 'savings'])) {
    const allocVal = allocated[key];
    const spentVal = spent[key];
    const balance = allocVal - spentVal;
    const usagePercent = allocVal > 0
      ? Math.round((spentVal / allocVal) * 100)
      : (spentVal > 0 ? 100 : 0);

    pots[key] = {
      key,
      allocated: allocVal,
      spent: spentVal,
      balance,
      usagePercent,
      status: getIndicatorStatus(usagePercent, balance)
    };
  }

  const totalBalance = pots.needs.balance + pots.wants.balance + pots.savings.balance;

  return {
    periodKey,
    totalIncome,
    totalExpense,
    totalDepositedToTargets,
    totalBalance,
    netCashflow: totalIncome - totalExpense,
    txCount: periodTx.length,
    pots
  };
}

/**
 * Compute Financial Health Score (0–100) and concise Indonesian insight text
 * based on adherence to the active 50/30/20 allocation ratios.
 * @param {ReturnType<typeof calculateSummary>} summary
 * @param {{ needs: number, wants: number, savings: number }} activeRatios
 * @returns {{ score: number, grade: string, status: 'safe' | 'warn' | 'danger', insight: string }}
 */
export function calculateHealthScore(summary, activeRatios) {
  const { totalIncome, totalExpense, pots, periodKey } = summary;
  const periodWord = periodKey === 'all' ? 'keseluruhan' : 'bulan ini';

  if (totalIncome === 0 && totalExpense === 0) {
    return {
      score: 0,
      grade: 'Belum Ada Data',
      status: 'warn',
      insight: `Belum ada transaksi pada periode ${formatMonthYearID(periodKey).toLowerCase()}. Catat pemasukan pertamamu!`
    };
  }

  if (totalIncome === 0 && totalExpense > 0) {
    return {
      score: 20,
      grade: 'Perlu Perhatian',
      status: 'danger',
      insight: `Ada pengeluaran tanpa pemasukan tercatat ${periodWord}. Cek saldo posmu agar tetap terkendali.`
    };
  }

  let score = 100;
  const issues = [];

  // 1. Wants discipline (heaviest lifestyle indicator)
  const wantsAlloc = pots.wants.allocated;
  const wantsSpent = pots.wants.spent;
  if (wantsAlloc > 0 && wantsSpent > wantsAlloc) {
    const overPct = Math.round(((wantsSpent - wantsAlloc) / wantsAlloc) * 100);
    score -= clamp(Math.round(overPct * 0.65), 8, 40);
    issues.push({
      severity: overPct,
      text: `Wants kamu ${overPct}% di atas batas ${periodWord}.`
    });
  } else if (pots.wants.usagePercent >= 85) {
    score -= 8;
    issues.push({
      severity: 5,
      text: `Pos Wants sudah terpakai ${pots.wants.usagePercent}% ${periodWord}, mulai rem pengeluaran hiburan.`
    });
  }

  // 2. Needs discipline
  const needsAlloc = pots.needs.allocated;
  const needsSpent = pots.needs.spent;
  if (needsAlloc > 0 && needsSpent > needsAlloc) {
    const overPct = Math.round(((needsSpent - needsAlloc) / needsAlloc) * 100);
    score -= clamp(Math.round(overPct * 0.6), 8, 35);
    issues.push({
      severity: overPct + 2,
      text: `Needs kamu ${overPct}% melebihi alokasi ${periodWord}.`
    });
  } else if (pots.needs.usagePercent > 90) {
    score -= 6;
    issues.push({
      severity: 6,
      text: `Penggunaan Needs sudah mencapai ${pots.needs.usagePercent}% ${periodWord}.`
    });
  }

  // 3. Savings preservation & actual net savings rate
  const netSaved = Math.max(0, totalIncome - totalExpense);
  const actualSavingsRate = Math.round((netSaved / totalIncome) * 100);
  const targetSavingsRate = Math.round(Number(activeRatios?.savings) || 20);

  if (actualSavingsRate < targetSavingsRate) {
    const gap = targetSavingsRate - actualSavingsRate;
    score -= clamp(gap * 1.2, 5, 25);
    if (issues.length === 0) {
      issues.push({
        severity: gap,
        text: `Rasio tabungan bersih ${actualSavingsRate}% (target ${targetSavingsRate}%).`
      });
    }
  }

  const finalScore = clamp(Math.round(score), 0, 100);
  let status = 'safe';
  let grade = 'Sangat Sehat';
  if (finalScore < 60) {
    status = 'danger';
    grade = 'Perlu Evaluasi';
  } else if (finalScore < 80) {
    status = 'warn';
    grade = 'Cukup Baik';
  } else if (finalScore < 90) {
    grade = 'Sehat';
  }

  issues.sort((a, b) => b.severity - a.severity);

  const insight = issues.length > 0
    ? issues[0].text
    : `Luar biasa! Arus kas ${periodWord} patuh aturan ${activeRatios.needs}/${activeRatios.wants}/${activeRatios.savings} dengan rasio simpan ${actualSavingsRate}%.`;

  return { score: finalScore, grade, status, insight };
}

/**
 * Compute average monthly savings allocation pace across recorded months.
 * @param {Array<object>} transactions
 * @param {{ needs: number, wants: number, savings: number }} fallbackRatios
 * @returns {number}
 */
export function calculateMonthlySavingsPace(transactions, fallbackRatios) {
  const monthlySavings = new Map();
  for (const tx of transactions || []) {
    if (tx.type !== 'income' || !tx.date) continue;
    const monthKey = tx.date.slice(0, 7);
    const split = tx.allocation || calculateSplit(tx.amount, tx.ratios || fallbackRatios);
    monthlySavings.set(monthKey, (monthlySavings.get(monthKey) || 0) + split.savings);
  }
  if (monthlySavings.size === 0) return 0;
  let total = 0;
  for (const val of monthlySavings.values()) total += val;
  return Math.round(total / monthlySavings.size);
}

/**
 * Compute progress and estimated months to achieve a savings target.
 * @param {{ id: string, name: string, targetAmount: number, deadline: string }} target
 * @param {Array<{ targetId: string, amount: number }>} savingsDeposits
 * @param {number} monthlySavingsPace
 * @returns {{
 *   savedAmount: number,
 *   remainingAmount: number,
 *   percent: number,
 *   isAchieved: boolean,
 *   estimatedMonths: number | null,
 *   estimateText: string
 * }}
 */
export function calculateTargetProgress(target, savingsDeposits, monthlySavingsPace) {
  const goal = Math.max(1, Math.round(Number(target?.targetAmount) || 0));
  const savedAmount = (savingsDeposits || [])
    .filter((d) => d.targetId === target.id)
    .reduce((acc, d) => acc + Math.max(0, Math.round(Number(d.amount) || 0)), 0);

  const remainingAmount = Math.max(0, goal - savedAmount);
  const percent = clamp(Math.round((savedAmount / goal) * 100), 0, 100);
  const isAchieved = remainingAmount === 0;

  if (isAchieved) {
    return {
      savedAmount,
      remainingAmount: 0,
      percent: 100,
      isAchieved: true,
      estimatedMonths: 0,
      estimateText: 'Target tercapai! Pertahankan kebiasaan menabungmu.'
    };
  }

  if (monthlySavingsPace <= 0) {
    return {
      savedAmount,
      remainingAmount,
      percent,
      isAchieved: false,
      estimatedMonths: null,
      estimateText: 'Catat pemasukan agar estimasi waktu tercapai bisa dihitung.'
    };
  }

  const estimatedMonths = Math.max(1, Math.ceil(remainingAmount / monthlySavingsPace));
  return {
    savedAmount,
    remainingAmount,
    percent,
    isAchieved: false,
    estimatedMonths,
    estimateText: `Dengan pace sekarang, target tercapai dalam ${estimatedMonths} bulan.`
  };
}

/**
 * Build a 6-month chronological series for income vs expense bar chart and spending trend line chart.
 * @param {Array<object>} transactions
 * @param {string} anchorMonthKey
 * @param {number} [monthsCount=6]
 * @returns {Array<{ monthKey: string, label: string, income: number, expense: number, needsSpent: number, wantsSpent: number }>}
 */
export function calculateMonthlySeries(transactions, anchorMonthKey, monthsCount = 6) {
  const keys = getLastNMonthKeys(anchorMonthKey, monthsCount);
  const buckets = new Map(
    keys.map((key) => [
      key,
      {
        monthKey: key,
        label: formatMonthYearID(key, true),
        income: 0,
        expense: 0,
        needsSpent: 0,
        wantsSpent: 0
      }
    ])
  );

  for (const tx of transactions || []) {
    if (!tx.date) continue;
    const key = tx.date.slice(0, 7);
    const bucket = buckets.get(key);
    if (!bucket) continue;
    const amount = Math.max(0, Math.round(Number(tx.amount) || 0));
    if (tx.type === 'income') {
      bucket.income += amount;
    } else if (tx.type === 'expense') {
      bucket.expense += amount;
      if (tx.pot === 'needs') bucket.needsSpent += amount;
      if (tx.pot === 'wants') bucket.wantsSpent += amount;
    }
  }

  return Array.from(buckets.values());
}

/**
 * Group expenses by category for analytics breakdown.
 * @param {Array<object>} transactions
 * @param {string} periodKey
 * @returns {Array<{ category: string, pot: 'needs' | 'wants', amount: number, count: number }>}
 */
export function calculateCategoryBreakdown(transactions, periodKey) {
  const filtered = filterByPeriod(transactions, periodKey).filter((t) => t.type === 'expense');
  const map = new Map();

  for (const tx of filtered) {
    const key = `${tx.pot}::${tx.category}`;
    const prev = map.get(key) || { category: tx.category, pot: tx.pot, amount: 0, count: 0 };
    prev.amount += Math.max(0, Math.round(Number(tx.amount) || 0));
    prev.count += 1;
    map.set(key, prev);
  }

  return Array.from(map.values()).sort((a, b) => b.amount - a.amount);
}
