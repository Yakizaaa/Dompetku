/**
 * DompetKu — UI Rendering, Modals, Animations, Toasts & Confetti
 * All user-provided strings are escaped via `escapeHtml()` to prevent XSS.
 */

import {
  EXPENSE_CATEGORIES,
  INCOME_SOURCES,
  POT_META,
  RATIO_PRESETS,
  calculateCategoryBreakdown,
  calculateMonthlySavingsPace,
  calculateSplit,
  calculateTargetProgress,
  validateRatios
} from './calculator.js';
import { renderBarChart, renderDonutChart, renderLineChart } from './charts.js';
import {
  clamp,
  escapeHtml,
  formatDateID,
  formatInputCurrency,
  formatMonthYearID,
  formatRupiah,
  getTodayISO,
  parseRupiahInput
} from './utils.js';

const ICON_PATHS = {
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  laptop: '<rect x="3" y="4" width="18" height="12" rx="2"/><line x1="2" y1="20" x2="22" y2="20"/>',
  sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
  store: '<path d="m2 7 4.4-3.7A2 2 0 0 1 7.7 3h8.6a2 2 0 0 1 1.3.3L22 7"/><path d="M4 11v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M2 7h20v2a2 2 0 0 1-4 0 2 2 0 0 1-4 0 2 2 0 0 1-4 0 2 2 0 0 1-4 0V7Z"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
  zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  'credit-card': '<rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>',
  wifi: '<path d="M5 13a10 10 0 0 1 14 0"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M2 8.82a15 15 0 0 1 20 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>',
  'heart-pulse': '<path d="M19 14c1.5-1.4 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/><path d="M3.2 12h4.3l1.5-3 2 6 1.5-3h3.3"/>',
  package: '<path d="M16.5 9.4 7.5 4.2"/><path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.3 7 12 12 20.7 7"/><line x1="12" y1="22" x2="12" y2="12"/>',
  film: '<rect x="2" y="2" width="20" height="20" rx="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/>',
  coffee: '<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/>',
  'shopping-bag': '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  gamepad: '<line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><line x1="15" y1="13" x2="15.01" y2="13"/><line x1="18" y1="11" x2="18.01" y2="11"/><rect x="2" y="6" width="20" height="12" rx="4"/>',
  tv: '<rect x="2" y="7" width="20" height="15" rx="2"/><polyline points="17 2 12 7 7 2"/>',
  cookie: '<path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5"/><path d="M8.5 8.5v.01"/><path d="M16 15.5v.01"/><path d="M12 12v.01"/><path d="M11 17v.01"/><path d="M7 14v.01"/>',
  plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
  edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  'chevron-left': '<polyline points="15 18 9 12 15 6"/>',
  'chevron-right': '<polyline points="9 18 15 12 9 6"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  'arrow-down-left': '<line x1="17" y1="7" x2="7" y2="17"/><polyline points="17 17 7 17 7 7"/>',
  'arrow-up-right': '<line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  piggy: '<path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z"/><path d="M2 9v1c0 1.1.9 2 2 2h1"/><path d="M16 11h.01"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>'
};

/**
 * Render an inline SVG icon by name.
 */
export function icon(name, size = 18) {
  const path = ICON_PATHS[name] || ICON_PATHS.package;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

/**
 * Lookup category/source icon name.
 */
function getTransactionIconName(tx) {
  if (tx.type === 'income') {
    const found = INCOME_SOURCES.find((s) => s.id === tx.source);
    return found ? found.icon : 'wallet';
  }
  const pool = EXPENSE_CATEGORIES[tx.pot] || [];
  const found = pool.find((c) => c.id === tx.category);
  return found ? found.icon : 'package';
}

/**
 * Check if user prefers reduced motion.
 */
function prefersReducedMotion() {
  return typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Animate numeric elements (`[data-count]`) with smooth ease-out count-up.
 */
export function runCountUpAnimations(container) {
  if (!container) return;
  const elements = container.querySelectorAll('[data-count]');
  const reduced = prefersReducedMotion();

  elements.forEach((el) => {
    const target = Math.round(Number(el.getAttribute('data-count')) || 0);
    const format = el.getAttribute('data-format') || 'rupiah';
    const renderVal = (val) => {
      el.textContent = format === 'number' ? String(val) : formatRupiah(val);
    };

    if (reduced) {
      renderVal(target);
      return;
    }

    const duration = 500;
    const start = performance.now();
    const tick = (now) => {
      const progress = clamp((now - start) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(target * eased);
      renderVal(current);
      if (progress < 1) requestAnimationFrame(tick);
      else renderVal(target);
    };
    requestAnimationFrame(tick);
  });
}

/**
 * Animate progress bars (`[data-progress-width]`) after DOM paint.
 */
export function runProgressAnimations(container) {
  if (!container) return;
  requestAnimationFrame(() => {
    container.querySelectorAll('[data-progress-width]').forEach((bar) => {
      bar.style.width = bar.getAttribute('data-progress-width') || '0%';
    });
    container.querySelectorAll('[data-ring-offset]').forEach((circle) => {
      circle.setAttribute('stroke-dashoffset', circle.getAttribute('data-ring-offset') || '0');
    });
  });
}

/**
 * Trigger tactile ripple effect on button clicks.
 */
export function triggerRipple(btn, event) {
  if (!btn || prefersReducedMotion()) return;
  const rect = btn.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);
  const wave = document.createElement('span');
  wave.className = 'ripple-wave';
  wave.style.width = `${size}px`;
  wave.style.height = `${size}px`;
  const clientX = event.clientX || rect.left + rect.width / 2;
  const clientY = event.clientY || rect.top + rect.height / 2;
  wave.style.left = `${clientX - rect.left - size / 2}px`;
  wave.style.top = `${clientY - rect.top - size / 2}px`;
  btn.appendChild(wave);
  setTimeout(() => wave.remove(), 550);
}

/**
 * Launch subtle celebratory confetti particles on savings target achievement.
 */
export function launchConfetti() {
  if (prefersReducedMotion()) return;
  const canvas = document.getElementById('confetti-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ['#4F7CFF', '#14C38E', '#FF5E8A', '#FBBF24', '#5BE3B0'];
  const pieces = Array.from({ length: 80 }, () => ({
    x: canvas.width * (0.2 + Math.random() * 0.6),
    y: canvas.height * 0.35,
    vx: (Math.random() - 0.5) * 11,
    vy: -4 - Math.random() * 9,
    size: 5 + Math.random() * 6,
    color: colors[Math.floor(Math.random() * colors.length)],
    rot: Math.random() * Math.PI * 2,
    vRot: (Math.random() - 0.5) * 0.25,
    alpha: 1
  }));

  let frame = 0;
  const draw = () => {
    frame += 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;

    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.32;
      p.rot += p.vRot;
      if (frame > 45) p.alpha -= 0.02;
      if (p.alpha > 0 && p.y < canvas.height + 20) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      }
    }

    if (alive) {
      requestAnimationFrame(draw);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };
  requestAnimationFrame(draw);
}

/**
 * Show a toast notification with optional action (e.g., Undo).
 */
export function showToast({ message, type = 'success', actionLabel = null, onAction = null, duration = 4500 }) {
  const region = document.getElementById('toast-region');
  if (!region) return;

  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;

  const msgSpan = document.createElement('span');
  msgSpan.textContent = message;
  toast.appendChild(msgSpan);

  if (actionLabel && typeof onAction === 'function') {
    const actionBtn = document.createElement('button');
    actionBtn.type = 'button';
    actionBtn.className = 'btn btn-secondary btn-sm';
    actionBtn.textContent = actionLabel;
    actionBtn.addEventListener('click', () => {
      onAction();
      toast.remove();
    });
    toast.appendChild(actionBtn);
  }

  region.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-6px)';
    toast.style.transition = 'opacity 180ms ease, transform 180ms ease';
    setTimeout(() => toast.remove(), 200);
  }, duration);
}

/* ==========================================================================
   Modal Management
   ========================================================================== */

let activeModalCleanup = null;

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.classList.remove('is-open');
  root.setAttribute('aria-hidden', 'true');
  if (typeof activeModalCleanup === 'function') {
    activeModalCleanup();
    activeModalCleanup = null;
  }
  setTimeout(() => {
    if (!root.classList.contains('is-open')) {
      root.innerHTML = '';
    }
  }, 260);
}

export function openModal(contentHtml, onMount) {
  const root = document.getElementById('modal-root');
  if (!root) return;
  if (typeof activeModalCleanup === 'function') {
    activeModalCleanup();
    activeModalCleanup = null;
  }

  root.innerHTML = `<div class="modal-dialog"><div class="modal-handle"></div>${contentHtml}</div>`;
  root.setAttribute('aria-hidden', 'false');
  requestAnimationFrame(() => root.classList.add('is-open'));

  const handleBackdropClick = (e) => {
    if (e.target === root) closeModal();
  };
  root.addEventListener('click', handleBackdropClick);

  const cleanupFns = [() => root.removeEventListener('click', handleBackdropClick)];

  root.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', closeModal);
  });

  if (typeof onMount === 'function') {
    const extraCleanup = onMount(root);
    if (typeof extraCleanup === 'function') cleanupFns.push(extraCleanup);
  }

  activeModalCleanup = () => cleanupFns.forEach((fn) => fn());
}

/**
 * Render Period Switcher HTML.
 */
export function renderPeriodControls(periodKey) {
  const isAll = periodKey === 'all';
  return `
    <div class="period-switcher" role="group" aria-label="Filter bulan">
      <button type="button" class="period-nav-btn" data-action="period-prev" ${isAll ? 'disabled' : ''} aria-label="Bulan sebelumnya">
        ${icon('chevron-left', 16)}
      </button>
      <span class="period-label">${escapeHtml(formatMonthYearID(periodKey))}</span>
      <button type="button" class="period-nav-btn" data-action="period-next" ${isAll ? 'disabled' : ''} aria-label="Bulan berikutnya">
        ${icon('chevron-right', 16)}
      </button>
    </div>
    <button type="button" class="period-all-btn ${isAll ? 'is-active' : ''}" data-action="period-toggle-all">
      Semua waktu
    </button>
  `;
}

/* ==========================================================================
   Transaction Form Modal (Income & Expense + Smart Overdraft Warning)
   ========================================================================== */

export function openTransactionModal({ mode = 'create', tx = null, ratios, pots, onSubmit }) {
  const initialType = tx?.type || 'income';
  const initialPot = tx?.pot || 'needs';
  const initialAmount = tx?.amount || 0;
  const initialDate = tx?.date || getTodayISO();
  const initialSource = tx?.source || INCOME_SOURCES[0].id;
  const initialCategory = tx?.category || EXPENSE_CATEGORIES[initialPot][0].id;
  const initialNote = tx?.note || '';

  const html = `
    <div class="modal-header">
      <h2 class="modal-title">${mode === 'edit' ? 'Edit Transaksi' : 'Catat Transaksi'}</h2>
      <button type="button" class="btn btn-icon" data-close-modal aria-label="Tutup">${icon('close', 18)}</button>
    </div>

    <form id="tx-form" class="form-stack" novalidate>
      <div class="segmented" role="tablist" aria-label="Jenis transaksi">
        <button type="button" class="segmented-btn ${initialType === 'income' ? 'is-active' : ''}" data-type="income">
          ${icon('arrow-down-left', 16)} Pemasukan
        </button>
        <button type="button" class="segmented-btn ${initialType === 'expense' ? 'is-active' : ''}" data-type="expense">
          ${icon('arrow-up-right', 16)} Pengeluaran
        </button>
      </div>

      <div class="form-group">
        <label class="form-label" for="tx-amount">
          <span>Nominal</span>
          <span class="text-muted">Rupiah (IDR)</span>
        </label>
        <div class="input-currency-wrap">
          <span class="input-currency-prefix">Rp</span>
          <input
            id="tx-amount"
            name="amount"
            type="text"
            inputmode="numeric"
            autocomplete="off"
            class="input input-currency tabular-nums"
            placeholder="0"
            value="${initialAmount > 0 ? escapeHtml(formatInputCurrency(initialAmount)) : ''}"
            required
          />
        </div>
        <div class="quick-chips" aria-label="Nominal cepat">
          <button type="button" class="chip-btn" data-chip="50000">+50rb</button>
          <button type="button" class="chip-btn" data-chip="100000">+100rb</button>
          <button type="button" class="chip-btn" data-chip="500000">+500rb</button>
        </div>
      </div>

      <div id="tx-dynamic-fields" class="form-stack"></div>

      <div class="form-row-2">
        <div class="form-group">
          <label class="form-label" for="tx-date">Tanggal</label>
          <input id="tx-date" name="date" type="date" class="input" value="${escapeHtml(initialDate)}" required />
          <span id="tx-date-hint" class="text-xs" style="color: var(--status-warn-text); display:none;">Tanggal berada di masa depan.</span>
        </div>
        <div class="form-group">
          <label class="form-label" for="tx-note">Catatan <span class="text-muted">(opsional)</span></label>
          <input id="tx-note" name="note" type="text" maxlength="100" class="input" placeholder="Contoh: Gaji / Makan siang" value="${escapeHtml(initialNote)}" />
        </div>
      </div>

      <div id="tx-warning-box" style="display:none; padding: 12px; border-radius: 12px; background: var(--status-warn-bg); border: 1px solid var(--status-warn); color: var(--text-primary); font-size: 13px;"></div>

      <div style="display:flex; gap: 10px; justify-content: flex-end; margin-top: 4px;">
        <button type="button" class="btn btn-secondary" data-close-modal>Batal</button>
        <button type="submit" class="btn btn-primary" id="tx-submit-btn">
          ${mode === 'edit' ? 'Simpan Perubahan' : 'Simpan Transaksi'}
        </button>
      </div>
    </form>
  `;

  openModal(html, (root) => {
    let currentType = initialType;
    let currentPot = initialPot;
    let currentSource = initialSource;
    let currentCategory = initialCategory;
    let overdraftConfirmed = false;

    const form = root.querySelector('#tx-form');
    const amountInput = root.querySelector('#tx-amount');
    const dateInput = root.querySelector('#tx-date');
    const dateHint = root.querySelector('#tx-date-hint');
    const dynamicEl = root.querySelector('#tx-dynamic-fields');
    const warningBox = root.querySelector('#tx-warning-box');
    const submitBtn = root.querySelector('#tx-submit-btn');

    const checkFutureDate = () => {
      dateHint.style.display = dateInput.value > getTodayISO() ? 'block' : 'none';
    };
    checkFutureDate();
    dateInput.addEventListener('change', checkFutureDate);

    const renderDynamicFields = () => {
      const amt = parseRupiahInput(amountInput.value);
      if (currentType === 'income') {
        const split = calculateSplit(amt, ratios);
        dynamicEl.innerHTML = `
          <div class="form-group">
            <label class="form-label" for="tx-source">Sumber Pemasukan</label>
            <select id="tx-source" class="select">
              ${INCOME_SOURCES.map((s) => `<option value="${escapeHtml(s.id)}" ${s.id === currentSource ? 'selected' : ''}>${escapeHtml(s.label)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <span class="form-label">Pratinjau Alokasi Otomatis (${ratios.needs}/${ratios.wants}/${ratios.savings})</span>
            <div class="split-preview">
              <div class="split-preview-item">
                <span class="split-preview-label" style="color:var(--needs-text)">Needs (${ratios.needs}%)</span>
                <span class="split-preview-val tabular-nums" id="prev-needs">${escapeHtml(formatRupiah(split.needs))}</span>
              </div>
              <div class="split-preview-item">
                <span class="split-preview-label" style="color:var(--wants-text)">Wants (${ratios.wants}%)</span>
                <span class="split-preview-val tabular-nums" id="prev-wants">${escapeHtml(formatRupiah(split.wants))}</span>
              </div>
              <div class="split-preview-item">
                <span class="split-preview-label" style="color:var(--savings-text)">Savings (${ratios.savings}%)</span>
                <span class="split-preview-val tabular-nums" id="prev-savings">${escapeHtml(formatRupiah(split.savings))}</span>
              </div>
            </div>
          </div>
        `;
        dynamicEl.querySelector('#tx-source').addEventListener('change', (e) => {
          currentSource = e.target.value;
        });
      } else {
        const categories = EXPENSE_CATEGORIES[currentPot];
        if (!categories.some((c) => c.id === currentCategory)) {
          currentCategory = categories[0].id;
        }
        const needsBal = pots.needs.balance;
        const wantsBal = pots.wants.balance;

        dynamicEl.innerHTML = `
          <div class="form-group">
            <span class="form-label">Ambil dari Pos</span>
            <div class="pot-selector">
              <button type="button" class="pot-option ${currentPot === 'needs' ? 'is-active' : ''}" data-pot="needs">
                <div class="font-bold text-sm" style="color:var(--needs-text)">Needs</div>
                <div class="text-xs text-muted tabular-nums">Sisa: ${escapeHtml(formatRupiah(needsBal))}</div>
              </button>
              <button type="button" class="pot-option ${currentPot === 'wants' ? 'is-active' : ''}" data-pot="wants">
                <div class="font-bold text-sm" style="color:var(--wants-text)">Wants</div>
                <div class="text-xs text-muted tabular-nums">Sisa: ${escapeHtml(formatRupiah(wantsBal))}</div>
              </button>
            </div>
          </div>
          <div class="form-group">
            <span class="form-label">Kategori</span>
            <div class="category-grid">
              ${categories.map((cat) => `
                <button type="button" class="category-chip ${cat.id === currentCategory ? 'is-active' : ''}" data-category="${escapeHtml(cat.id)}">
                  ${icon(cat.icon, 16)}
                  <span>${escapeHtml(cat.label)}</span>
                </button>
              `).join('')}
            </div>
          </div>
        `;

        dynamicEl.querySelectorAll('.pot-option').forEach((btn) => {
          btn.addEventListener('click', () => {
            currentPot = btn.getAttribute('data-pot');
            overdraftConfirmed = false;
            warningBox.style.display = 'none';
            submitBtn.textContent = mode === 'edit' ? 'Simpan Perubahan' : 'Simpan Transaksi';
            renderDynamicFields();
          });
        });

        dynamicEl.querySelectorAll('.category-chip').forEach((btn) => {
          btn.addEventListener('click', () => {
            currentCategory = btn.getAttribute('data-category');
            dynamicEl.querySelectorAll('.category-chip').forEach((c) => c.classList.remove('is-active'));
            btn.classList.add('is-active');
          });
        });
      }
    };

    const updateLivePreview = () => {
      overdraftConfirmed = false;
      warningBox.style.display = 'none';
      submitBtn.textContent = mode === 'edit' ? 'Simpan Perubahan' : 'Simpan Transaksi';
      if (currentType === 'income') {
        const amt = parseRupiahInput(amountInput.value);
        const split = calculateSplit(amt, ratios);
        const pN = dynamicEl.querySelector('#prev-needs');
        const pW = dynamicEl.querySelector('#prev-wants');
        const pS = dynamicEl.querySelector('#prev-savings');
        if (pN) pN.textContent = formatRupiah(split.needs);
        if (pW) pW.textContent = formatRupiah(split.wants);
        if (pS) pS.textContent = formatRupiah(split.savings);
      }
    };

    renderDynamicFields();
    setTimeout(() => amountInput.focus(), 60);

    amountInput.addEventListener('input', () => {
      amountInput.value = formatInputCurrency(amountInput.value);
      updateLivePreview();
    });

    root.querySelectorAll('[data-chip]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const add = Number(chip.getAttribute('data-chip')) || 0;
        const nextVal = parseRupiahInput(amountInput.value) + add;
        amountInput.value = formatInputCurrency(nextVal);
        updateLivePreview();
      });
    });

    root.querySelectorAll('.segmented-btn').forEach((tab) => {
      tab.addEventListener('click', () => {
        currentType = tab.getAttribute('data-type');
        overdraftConfirmed = false;
        warningBox.style.display = 'none';
        submitBtn.textContent = mode === 'edit' ? 'Simpan Perubahan' : 'Simpan Transaksi';
        root.querySelectorAll('.segmented-btn').forEach((b) => b.classList.remove('is-active'));
        tab.classList.add('is-active');
        renderDynamicFields();
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const amount = parseRupiahInput(amountInput.value);
      if (amount <= 0) {
        warningBox.style.display = 'block';
        warningBox.innerHTML = '<strong>Nominal belum diisi.</strong> Masukkan nominal lebih dari Rp 0.';
        amountInput.focus();
        return;
      }

      if (!dateInput.value) {
        warningBox.style.display = 'block';
        warningBox.innerHTML = '<strong>Tanggal wajib diisi.</strong>';
        dateInput.focus();
        return;
      }

      // Smart Overdraft Check for Expense
      if (currentType === 'expense' && !overdraftConfirmed) {
        let available = pots[currentPot].balance;
        // If editing same pot expense, add back old amount to simulate true remaining
        if (mode === 'edit' && tx?.type === 'expense' && tx.pot === currentPot) {
          available += tx.amount;
        }
        if (amount > available) {
          overdraftConfirmed = true;
          const potName = POT_META[currentPot].shortName;
          warningBox.style.display = 'block';
          warningBox.innerHTML = `
            <div style="display:flex; align-items:flex-start; gap:8px;">
              ${icon('alert', 18)}
              <div>
                <strong>Saldo ${escapeHtml(potName)} kamu tinggal ${escapeHtml(formatRupiah(available))}, lanjutkan?</strong><br/>
                <span>Jika dilanjutkan, saldo pos ${escapeHtml(potName)} akan menjadi minus (${escapeHtml(formatRupiah(available - amount))}). Klik tombol di bawah untuk konfirmasi.</span>
              </div>
            </div>
          `;
          submitBtn.textContent = 'Ya, Lanjutkan Pengeluaran';
          return;
        }
      }

      const note = root.querySelector('#tx-note').value.trim();
      onSubmit({
        type: currentType,
        amount,
        source: currentSource,
        pot: currentPot,
        category: currentCategory,
        date: dateInput.value,
        note
      });
      closeModal();
    });
  });
}

/**
 * Animated 50/30/20 Allocation Reveal Modal right after saving new income.
 */
export function openAllocationRevealModal(tx) {
  const split = tx.allocation;
  const ratios = tx.ratios || { needs: 50, wants: 30, savings: 20 };

  const html = `
    <div class="modal-header">
      <div>
        <h2 class="modal-title">Pemasukan Berhasil Dibagi!</h2>
        <p class="text-xs text-muted">Aturan ${ratios.needs}/${ratios.wants}/${ratios.savings} diterapkan otomatis</p>
      </div>
      <button type="button" class="btn btn-icon" data-close-modal aria-label="Tutup">${icon('close', 18)}</button>
    </div>

    <div style="text-align:center; padding: 12px 0 18px;">
      <div class="text-xs text-muted">Total Pemasukan Masuk (${escapeHtml(tx.source || 'Pemasukan')})</div>
      <div class="tabular-nums" style="font-size: 2rem; font-weight: 800; color: var(--savings-text); margin-top:4px;" data-count="${tx.amount}">Rp 0</div>
    </div>

    <div class="allocation-cascade">
      <div class="cascade-item">
        <div>
          <div class="font-bold text-sm">Needs (${ratios.needs}%)</div>
          <div class="text-xs text-muted">Kebutuhan pokok & tagihan</div>
        </div>
        <div class="font-bold tabular-nums" style="color:var(--needs-text)" data-count="${split.needs}">Rp 0</div>
      </div>
      <div class="cascade-item">
        <div>
          <div class="font-bold text-sm">Wants (${ratios.wants}%)</div>
          <div class="text-xs text-muted">Hiburan & gaya hidup</div>
        </div>
        <div class="font-bold tabular-nums" style="color:var(--wants-text)" data-count="${split.wants}">Rp 0</div>
      </div>
      <div class="cascade-item">
        <div>
          <div class="font-bold text-sm">Savings (${ratios.savings}%)</div>
          <div class="text-xs text-muted">Tabungan & target masa depan</div>
        </div>
        <div class="font-bold tabular-nums" style="color:var(--savings-text)" data-count="${split.savings}">Rp 0</div>
      </div>
    </div>

    <div style="margin-top: 20px; display:flex; justify-content:flex-end;">
      <button type="button" class="btn btn-primary" data-close-modal style="width:100%;">Mantap, Lanjutkan</button>
    </div>
  `;

  openModal(html, (root) => {
    runCountUpAnimations(root);
  });
}

/* ==========================================================================
   Savings Target & Deposit Modals
   ========================================================================== */

export function openTargetModal({ onSubmit }) {
  const html = `
    <div class="modal-header">
      <h2 class="modal-title">Buat Target Tabungan</h2>
      <button type="button" class="btn btn-icon" data-close-modal aria-label="Tutup">${icon('close', 18)}</button>
    </div>
    <form id="target-form" class="form-stack">
      <div class="form-group">
        <label class="form-label" for="target-name">Nama Target</label>
        <input id="target-name" class="input" type="text" maxlength="60" placeholder="Contoh: Dana Darurat, Laptop Baru" required />
      </div>
      <div class="form-group">
        <label class="form-label" for="target-amount">Nominal Target</label>
        <div class="input-currency-wrap">
          <span class="input-currency-prefix">Rp</span>
          <input id="target-amount" class="input input-currency tabular-nums" type="text" inputmode="numeric" placeholder="0" required />
        </div>
        <div class="quick-chips">
          <button type="button" class="chip-btn" data-chip="1000000">+1 jt</button>
          <button type="button" class="chip-btn" data-chip="5000000">+5 jt</button>
          <button type="button" class="chip-btn" data-chip="10000000">+10 jt</button>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label" for="target-deadline">Deadline Target</label>
        <input id="target-deadline" class="input" type="date" value="${escapeHtml(getTodayISO())}" required />
      </div>
      <div style="display:flex; gap:10px; justify-content:flex-end;">
        <button type="button" class="btn btn-secondary" data-close-modal>Batal</button>
        <button type="submit" class="btn btn-primary">Simpan Target</button>
      </div>
    </form>
  `;

  openModal(html, (root) => {
    const amountInput = root.querySelector('#target-amount');
    amountInput.addEventListener('input', () => {
      amountInput.value = formatInputCurrency(amountInput.value);
    });
    root.querySelectorAll('[data-chip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = parseRupiahInput(amountInput.value) + Number(btn.getAttribute('data-chip'));
        amountInput.value = formatInputCurrency(next);
      });
    });
    root.querySelector('#target-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = root.querySelector('#target-name').value.trim();
      const targetAmount = parseRupiahInput(amountInput.value);
      const deadline = root.querySelector('#target-deadline').value;
      if (!name || targetAmount < 1000) {
        showToast({ message: 'Isi nama target dan nominal minimal Rp 1.000.', type: 'warning' });
        return;
      }
      onSubmit({ name, targetAmount, deadline });
      closeModal();
    });
  });
}

export function openDepositModal({ target, availableSavings, remainingToGoal, onSubmit }) {
  const html = `
    <div class="modal-header">
      <div>
        <h2 class="modal-title">Setor ke Target</h2>
        <p class="text-xs text-muted">${escapeHtml(target.name)}</p>
      </div>
      <button type="button" class="btn btn-icon" data-close-modal aria-label="Tutup">${icon('close', 18)}</button>
    </div>
    <form id="deposit-form" class="form-stack">
      <div class="pace-pill">
        Saldo Pos Savings tersedia: <strong class="tabular-nums">${escapeHtml(formatRupiah(availableSavings))}</strong><br/>
        Sisa menuju target: <strong class="tabular-nums">${escapeHtml(formatRupiah(remainingToGoal))}</strong>
      </div>
      <div class="form-group">
        <label class="form-label" for="dep-amount">Nominal Setoran</label>
        <div class="input-currency-wrap">
          <span class="input-currency-prefix">Rp</span>
          <input id="dep-amount" class="input input-currency tabular-nums" type="text" inputmode="numeric" placeholder="0" required />
        </div>
        <div class="quick-chips">
          <button type="button" class="chip-btn" data-chip="100000">+100rb</button>
          <button type="button" class="chip-btn" data-chip="500000">+500rb</button>
          ${availableSavings > 0 ? `<button type="button" class="chip-btn" id="use-all-savings">Pakai Semua Saldo</button>` : ''}
        </div>
      </div>
      <div class="form-row-2">
        <div class="form-group">
          <label class="form-label" for="dep-date">Tanggal</label>
          <input id="dep-date" class="input" type="date" value="${escapeHtml(getTodayISO())}" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="dep-note">Catatan</label>
          <input id="dep-note" class="input" type="text" maxlength="80" placeholder="Setoran rutin" />
        </div>
      </div>
      <div id="dep-warn" style="display:none; padding:10px 12px; border-radius:12px; background:var(--status-warn-bg); border:1px solid var(--status-warn); font-size:13px;"></div>
      <div style="display:flex; gap:10px; justify-content:flex-end;">
        <button type="button" class="btn btn-secondary" data-close-modal>Batal</button>
        <button type="submit" class="btn btn-primary" id="dep-submit-btn">Setor Sekarang</button>
      </div>
    </form>
  `;

  openModal(html, (root) => {
    let confirmed = false;
    const amountInput = root.querySelector('#dep-amount');
    const warnBox = root.querySelector('#dep-warn');
    const submitBtn = root.querySelector('#dep-submit-btn');

    amountInput.addEventListener('input', () => {
      amountInput.value = formatInputCurrency(amountInput.value);
      confirmed = false;
      warnBox.style.display = 'none';
      submitBtn.textContent = 'Setor Sekarang';
    });

    root.querySelectorAll('[data-chip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = parseRupiahInput(amountInput.value) + Number(btn.getAttribute('data-chip'));
        amountInput.value = formatInputCurrency(next);
        confirmed = false;
        warnBox.style.display = 'none';
      });
    });

    const useAllBtn = root.querySelector('#use-all-savings');
    if (useAllBtn) {
      useAllBtn.addEventListener('click', () => {
        const suggested = Math.min(availableSavings, remainingToGoal > 0 ? remainingToGoal : availableSavings);
        amountInput.value = formatInputCurrency(suggested);
      });
    }

    root.querySelector('#deposit-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const amount = parseRupiahInput(amountInput.value);
      if (amount <= 0) {
        showToast({ message: 'Nominal setoran harus lebih dari Rp 0.', type: 'warning' });
        return;
      }
      if (amount > availableSavings && !confirmed) {
        confirmed = true;
        warnBox.style.display = 'block';
        warnBox.innerHTML = `<strong>Saldo Pos Savings tersisa ${escapeHtml(formatRupiah(availableSavings))}.</strong> Jika dilanjutkan, saldo pos Savings akan menjadi minus. Klik lagi untuk lanjut.`;
        submitBtn.textContent = 'Tetap Setor';
        return;
      }
      onSubmit({
        targetId: target.id,
        amount,
        date: root.querySelector('#dep-date').value || getTodayISO(),
        note: root.querySelector('#dep-note').value.trim() || `Setor ke ${target.name}`
      });
      closeModal();
    });
  });
}

export function openConfirmModal({ title, message, confirmLabel = 'Hapus', danger = true, onConfirm }) {
  const html = `
    <div class="modal-header">
      <h2 class="modal-title">${escapeHtml(title)}</h2>
      <button type="button" class="btn btn-icon" data-close-modal aria-label="Tutup">${icon('close', 18)}</button>
    </div>
    <p class="text-sm text-secondary" style="margin-bottom: 20px;">${escapeHtml(message)}</p>
    <div style="display:flex; gap:10px; justify-content:flex-end;">
      <button type="button" class="btn btn-secondary" data-close-modal>Batal</button>
      <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="confirm-yes-btn">${escapeHtml(confirmLabel)}</button>
    </div>
  `;
  openModal(html, (root) => {
    root.querySelector('#confirm-yes-btn').addEventListener('click', () => {
      onConfirm();
      closeModal();
    });
  });
}

export function openDoubleResetModal(onFinalReset) {
  const html = `
    <div class="modal-header">
      <h2 class="modal-title">Reset Semua Data?</h2>
      <button type="button" class="btn btn-icon" data-close-modal aria-label="Tutup">${icon('close', 18)}</button>
    </div>
    <div id="reset-step-1">
      <p class="text-sm text-secondary" style="margin-bottom: 16px;">
        Semua riwayat pemasukan, pengeluaran, dan target tabungan akan dihapus permanen dari browser ini. Pastikan kamu sudah export backup JSON bila diperlukan.
      </p>
      <div style="display:flex; gap:10px; justify-content:flex-end;">
        <button type="button" class="btn btn-secondary" data-close-modal>Batal</button>
        <button type="button" class="btn btn-danger" id="reset-next-btn">Lanjut ke Konfirmasi Akhir</button>
      </div>
    </div>
    <div id="reset-step-2" style="display:none;">
      <p class="text-sm font-semibold" style="color:var(--status-danger-text); margin-bottom:16px;">
        Konfirmasi ke-2: Tindakan ini tidak bisa dibatalkan. Yakin ingin mengosongkan DompetKu sekarang?
      </p>
      <div style="display:flex; gap:10px; justify-content:flex-end;">
        <button type="button" class="btn btn-secondary" data-close-modal>Batalkan</button>
        <button type="button" class="btn btn-danger" id="reset-final-btn">Ya, Hapus Permanen</button>
      </div>
    </div>
  `;
  openModal(html, (root) => {
    root.querySelector('#reset-next-btn').addEventListener('click', () => {
      root.querySelector('#reset-step-1').style.display = 'none';
      root.querySelector('#reset-step-2').style.display = 'block';
    });
    root.querySelector('#reset-final-btn').addEventListener('click', () => {
      onFinalReset();
      closeModal();
    });
  });
}

/* ==========================================================================
   Shared Row & Card Renderers
   ========================================================================== */

function renderTransactionRow(tx, { showActions = false } = {}) {
  const isIncome = tx.type === 'income';
  const avatarClass = isIncome ? 'tx-avatar--income' : `tx-avatar--${tx.pot || 'needs'}`;
  const title = isIncome ? tx.source : tx.category;
  const potBadge = isIncome
    ? `<span class="badge badge--savings">Auto Split</span>`
    : `<span class="badge badge--${tx.pot}">${escapeHtml(POT_META[tx.pot]?.shortName || 'Needs')}</span>`;

  return `
    <div class="tx-item" data-tx-id="${escapeHtml(tx.id)}">
      <div class="tx-left">
        <div class="tx-avatar ${avatarClass}">${icon(getTransactionIconName(tx), 18)}</div>
        <div class="tx-info">
          <div class="tx-title">${escapeHtml(title)}${tx.note ? ` <span class="text-muted font-semibold" style="font-weight:500;">• ${escapeHtml(tx.note)}</span>` : ''}</div>
          <div class="tx-meta">
            <span>${escapeHtml(formatDateID(tx.date))}</span>
            ${potBadge}
          </div>
        </div>
      </div>
      <div class="tx-right">
        <div class="tx-amount tabular-nums ${isIncome ? 'tx-amount--income' : 'tx-amount--expense'}">
          ${isIncome ? '+' : '-'}${escapeHtml(formatRupiah(tx.amount))}
        </div>
        ${showActions ? `
          <div class="tx-actions">
            <button type="button" class="btn btn-icon" style="width:32px;height:32px;" data-action="edit-tx" data-id="${escapeHtml(tx.id)}" aria-label="Edit transaksi" title="Edit">
              ${icon('edit', 14)}
            </button>
            <button type="button" class="btn btn-icon" style="width:32px;height:32px;" data-action="delete-tx" data-id="${escapeHtml(tx.id)}" aria-label="Hapus transaksi" title="Hapus">
              ${icon('trash', 14)}
            </button>
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

function renderPotCard(pot, ratioPct) {
  const meta = POT_META[pot.key];
  const isNeg = pot.balance < 0;
  const ringRadius = 24;
  const circumference = 2 * Math.PI * ringRadius;
  const visualPct = clamp(pot.usagePercent, 0, 100);
  const ringOffset = circumference - (visualPct / 100) * circumference;

  const statusColor = pot.status === 'danger'
    ? 'var(--status-danger)'
    : pot.status === 'warn'
      ? 'var(--status-warn)'
      : 'var(--status-safe)';

  const statusLabel = isNeg
    ? 'Minus'
    : pot.status === 'danger'
      ? '>90% Kritis'
      : pot.status === 'warn'
        ? '70–90% Waspada'
        : '<70% Aman';

  const potIconName = pot.key === 'needs' ? 'shield' : pot.key === 'wants' ? 'sparkles' : 'piggy';
  const spentLabel = pot.key === 'savings' ? 'Disetor ke Target' : 'Total Terpakai';

  return `
    <article class="pot-card pot-card--${pot.key} ${isNeg ? 'pot-card--negative' : ''}">
      <div class="pot-header">
        <div class="pot-identity">
          <div class="pot-icon pot-icon--${pot.key}">${icon(potIconName, 20)}</div>
          <div>
            <div class="pot-name">${escapeHtml(meta.name)}</div>
            <div class="pot-ratio-label">Porsi ${ratioPct}% dari pemasukan</div>
          </div>
        </div>
        <span class="badge badge--${pot.status}">${escapeHtml(statusLabel)}</span>
      </div>

      <div class="pot-main">
        <div>
          <div class="pot-balance-label">Saldo Tersisa</div>
          <div class="pot-balance-value tabular-nums ${isNeg ? 'is-negative' : ''}" data-count="${pot.balance}">
            ${escapeHtml(formatRupiah(pot.balance))}
          </div>
        </div>

        <div class="progress-ring" aria-label="Penggunaan ${pot.usagePercent}%">
          <svg viewBox="0 0 60 60">
            <circle class="progress-ring-bg" cx="30" cy="30" r="${ringRadius}" />
            <circle
              class="progress-ring-fill"
              cx="30"
              cy="30"
              r="${ringRadius}"
              stroke="${statusColor}"
              stroke-dasharray="${circumference}"
              stroke-dashoffset="${circumference}"
              data-ring-offset="${ringOffset}"
            />
          </svg>
          <div class="progress-ring-text tabular-nums">${pot.usagePercent}%</div>
        </div>
      </div>

      <div class="progress-track" aria-hidden="true">
        <div class="progress-fill progress-fill--${pot.status}" data-progress-width="${visualPct}%"></div>
      </div>

      <div class="pot-meta">
        <div>
          <div class="pot-meta-label">Total Alokasi</div>
          <div class="pot-meta-val tabular-nums">${escapeHtml(formatRupiah(pot.allocated))}</div>
        </div>
        <div>
          <div class="pot-meta-label">${spentLabel}</div>
          <div class="pot-meta-val tabular-nums">${escapeHtml(formatRupiah(pot.spent))}</div>
        </div>
      </div>
    </article>
  `;
}

/* ==========================================================================
   Page View Renderers
   ========================================================================== */

export function renderDashboardView(container, state, summary, health, series) {
  const isEmpty = state.transactions.length === 0;
  const recentTx = [...state.transactions]
    .filter((t) => state.period === 'all' || (t.date && t.date.startsWith(state.period)))
    .sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || '').localeCompare(a.createdAt || ''))
    .slice(0, 5);

  const healthRadius = 40;
  const healthCirc = 2 * Math.PI * healthRadius;
  const healthOffset = healthCirc - (clamp(health.score, 0, 100) / 100) * healthCirc;
  const healthStroke = health.status === 'danger'
    ? 'var(--status-danger)'
    : health.status === 'warn'
      ? 'var(--status-warn)'
      : 'var(--status-safe)';

  container.innerHTML = `
    <div class="view-section" style="display:flex; flex-direction:column; gap: var(--space-6);">
      ${isEmpty ? `
        <section class="card" style="border-style:dashed; border-color: var(--needs-border);">
          <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:16px;">
            <div>
              <h2 class="card-title">Selamat datang di DompetKu!</h2>
              <p class="text-sm text-secondary" style="margin-top:4px;">
                Belum ada transaksi tercatat. Muat 3 bulan data demo realistis untuk melihat dashboard penuh, atau langsung catat pemasukan pertamamu.
              </p>
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:10px;">
              <button type="button" class="btn btn-secondary" data-action="load-demo">Muat Data Demo (3 Bulan)</button>
              <button type="button" class="btn btn-primary" data-action="open-tx-modal">+ Catat Pemasukan</button>
            </div>
          </div>
        </section>
      ` : ''}

      <!-- Hero Balance + Financial Health Score -->
      <section class="grid hero-grid">
        <div class="hero-card">
          <div class="hero-top">
            <div>
              <div class="hero-label">Total Saldo Tersedia (${escapeHtml(formatMonthYearID(state.period))})</div>
              <div class="hero-balance tabular-nums" data-count="${summary.totalBalance}">${escapeHtml(formatRupiah(summary.totalBalance))}</div>
            </div>
            <div class="hero-pill">
              <span>Aturan ${state.ratios.needs}/${state.ratios.wants}/${state.ratios.savings}</span>
            </div>
          </div>

          <div class="hero-stats">
            <div>
              <div class="hero-stat-label">${icon('arrow-down-left', 13)} Pemasukan</div>
              <div class="hero-stat-value tabular-nums">${escapeHtml(formatRupiah(summary.totalIncome))}</div>
            </div>
            <div>
              <div class="hero-stat-label">${icon('arrow-up-right', 13)} Pengeluaran</div>
              <div class="hero-stat-value tabular-nums">${escapeHtml(formatRupiah(summary.totalExpense))}</div>
            </div>
            <div>
              <div class="hero-stat-label">${icon('target', 13)} Setoran Target</div>
              <div class="hero-stat-value tabular-nums">${escapeHtml(formatRupiah(summary.totalDepositedToTargets))}</div>
            </div>
          </div>
        </div>

        <div class="card health-card">
          <div class="card-header" style="margin-bottom:0;">
            <div>
              <h2 class="card-title">Financial Health Score</h2>
              <p class="card-subtitle">Kepatuhan aturan ${state.ratios.needs}/${state.ratios.wants}/${state.ratios.savings}</p>
            </div>
            <span class="badge badge--${health.status}">${escapeHtml(health.grade)}</span>
          </div>

          <div class="health-body">
            <div class="health-ring-wrap">
              <svg width="96" height="96" viewBox="0 0 96 96" style="transform: rotate(-90deg);">
                <circle cx="48" cy="48" r="${healthRadius}" fill="none" stroke="var(--surface-3)" stroke-width="9"/>
                <circle
                  cx="48" cy="48" r="${healthRadius}"
                  fill="none" stroke="${healthStroke}" stroke-width="9" stroke-linecap="round"
                  stroke-dasharray="${healthCirc}"
                  stroke-dashoffset="${healthCirc}"
                  data-ring-offset="${healthOffset}"
                  style="transition: stroke-dashoffset 820ms cubic-bezier(0.22, 1, 0.36, 1);"
                />
              </svg>
              <div class="health-ring-center">
                <span class="health-score-num tabular-nums" data-count="${health.score}" data-format="number">${health.score}</span>
                <span class="health-score-max">/ 100</span>
              </div>
            </div>
            <div class="health-insight-box">${escapeHtml(health.insight)}</div>
          </div>
        </div>
      </section>

      <!-- 3 Pos Cards (Needs, Wants, Savings) -->
      <section class="grid pots-grid" aria-label="Ringkasan 3 Pos Keuangan">
        ${renderPotCard(summary.pots.needs, state.ratios.needs)}
        ${renderPotCard(summary.pots.wants, state.ratios.wants)}
        ${renderPotCard(summary.pots.savings, state.ratios.savings)}
      </section>

      <!-- Donut & Bar Charts -->
      <section class="grid charts-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Komposisi Alokasi</h2>
              <p class="card-subtitle">Distribusi pemasukan ke 3 pos periode ini</p>
            </div>
          </div>
          <div class="chart-container" id="dash-donut-chart"></div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Pemasukan vs Pengeluaran</h2>
              <p class="card-subtitle">Perbandingan arus kas 6 bulan terakhir</p>
            </div>
          </div>
          <div class="chart-container" id="dash-bar-chart"></div>
        </div>
      </section>

      <!-- Line Chart & 5 Latest Transactions -->
      <section class="grid bottom-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Tren Pengeluaran 6 Bulan</h2>
              <p class="card-subtitle">Pergerakan total pengeluaran bulanan</p>
            </div>
          </div>
          <div class="chart-container" id="dash-line-chart"></div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">5 Transaksi Terakhir</h2>
              <p class="card-subtitle">${escapeHtml(formatMonthYearID(state.period))}</p>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-navigate="transaksi">Lihat Semua</button>
          </div>

          ${recentTx.length > 0 ? `
            <div class="tx-list">
              ${recentTx.map((tx) => renderTransactionRow(tx)).join('')}
            </div>
          ` : `
            <div class="empty-state" style="padding:24px 12px;">
              <p class="text-sm text-muted">Belum ada transaksi di periode ini.</p>
            </div>
          `}
        </div>
      </section>
    </div>
  `;

  renderDonutChart(container.querySelector('#dash-donut-chart'), summary.pots, summary.totalIncome);
  renderBarChart(container.querySelector('#dash-bar-chart'), series);
  renderLineChart(container.querySelector('#dash-line-chart'), series);
  runCountUpAnimations(container);
  runProgressAnimations(container);
}

export function renderTransactionsView(container, state, filters) {
  const allCats = [
    ...INCOME_SOURCES.map((s) => s.id),
    ...EXPENSE_CATEGORIES.needs.map((c) => c.id),
    ...EXPENSE_CATEGORIES.wants.map((c) => c.id)
  ];

  let list = [...state.transactions];
  if (state.period !== 'all' && filters.respectPeriod) {
    list = list.filter((t) => t.date && t.date.startsWith(state.period));
  }
  if (filters.type !== 'all') {
    list = list.filter((t) => t.type === filters.type);
  }
  if (filters.pot !== 'all') {
    if (filters.pot === 'income') list = list.filter((t) => t.type === 'income');
    else list = list.filter((t) => t.pot === filters.pot);
  }
  if (filters.category !== 'all') {
    list = list.filter((t) => t.category === filters.category || t.source === filters.category);
  }
  if (filters.dateFrom) {
    list = list.filter((t) => t.date >= filters.dateFrom);
  }
  if (filters.dateTo) {
    list = list.filter((t) => t.date <= filters.dateTo);
  }
  if (filters.query.trim()) {
    const q = filters.query.trim().toLowerCase();
    list = list.filter((t) =>
      (t.note || '').toLowerCase().includes(q) ||
      (t.category || '').toLowerCase().includes(q) ||
      (t.source || '').toLowerCase().includes(q) ||
      String(t.amount).includes(q)
    );
  }

  list.sort((a, b) => {
    if (filters.sort === 'oldest') return a.date.localeCompare(b.date);
    if (filters.sort === 'highest') return b.amount - a.amount;
    if (filters.sort === 'lowest') return a.amount - b.amount;
    return b.date.localeCompare(a.date) || (b.createdAt || '').localeCompare(a.createdAt || '');
  });

  const totalFilteredIn = list.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalFilteredOut = list.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  container.innerHTML = `
    <div class="view-section" style="display:flex; flex-direction:column; gap: var(--space-4);">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Filter & Pencarian</h2>
            <p class="card-subtitle">Menampilkan ${list.length} transaksi • Masuk ${escapeHtml(formatRupiah(totalFilteredIn))} • Keluar ${escapeHtml(formatRupiah(totalFilteredOut))}</p>
          </div>
          <label style="display:inline-flex; align-items:center; gap:8px; font-size:12px; font-weight:600; cursor:pointer;">
            <input type="checkbox" id="filter-respect-period" ${filters.respectPeriod ? 'checked' : ''} />
            <span>Sesuai Periode (${escapeHtml(formatMonthYearID(state.period))})</span>
          </label>
        </div>

        <div class="filter-toolbar">
          <div class="search-wrap">
            ${icon('search', 16)}
            <input id="tx-search-input" class="input search-input" type="search" placeholder="Cari catatan, kategori, nominal (/)" value="${escapeHtml(filters.query)}" />
          </div>

          <select id="filter-type" class="select" aria-label="Filter jenis">
            <option value="all" ${filters.type === 'all' ? 'selected' : ''}>Semua Jenis</option>
            <option value="income" ${filters.type === 'income' ? 'selected' : ''}>Pemasukan</option>
            <option value="expense" ${filters.type === 'expense' ? 'selected' : ''}>Pengeluaran</option>
          </select>

          <select id="filter-pot" class="select" aria-label="Filter pos">
            <option value="all" ${filters.pot === 'all' ? 'selected' : ''}>Semua Pos</option>
            <option value="needs" ${filters.pot === 'needs' ? 'selected' : ''}>Pos Needs</option>
            <option value="wants" ${filters.pot === 'wants' ? 'selected' : ''}>Pos Wants</option>
            <option value="income" ${filters.pot === 'income' ? 'selected' : ''}>Alokasi Masuk</option>
          </select>

          <select id="filter-category" class="select" aria-label="Filter kategori">
            <option value="all" ${filters.category === 'all' ? 'selected' : ''}>Semua Kategori</option>
            ${allCats.map((cat) => `<option value="${escapeHtml(cat)}" ${filters.category === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`).join('')}
          </select>

          <select id="filter-sort" class="select" aria-label="Urutkan">
            <option value="newest" ${filters.sort === 'newest' ? 'selected' : ''}>Terbaru</option>
            <option value="oldest" ${filters.sort === 'oldest' ? 'selected' : ''}>Terlama</option>
            <option value="highest" ${filters.sort === 'highest' ? 'selected' : ''}>Nominal Terbesar</option>
            <option value="lowest" ${filters.sort === 'lowest' ? 'selected' : ''}>Nominal Terkecil</option>
          </select>
        </div>

        <div class="form-row-2" style="margin-top: 12px;">
          <div class="form-group">
            <label class="form-label" for="filter-date-from">Dari Tanggal</label>
            <input id="filter-date-from" type="date" class="input" value="${escapeHtml(filters.dateFrom)}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="filter-date-to">Sampai Tanggal</label>
            <input id="filter-date-to" type="date" class="input" value="${escapeHtml(filters.dateTo)}" />
          </div>
        </div>
      </div>

      <div class="card">
        ${list.length > 0 ? `
          <div class="tx-list" id="tx-full-list">
            ${list.map((tx) => renderTransactionRow(tx, { showActions: true })).join('')}
          </div>
        ` : `
          <div class="empty-state">
            <svg viewBox="0 0 120 120" fill="none" aria-hidden="true">
              <rect x="20" y="26" width="80" height="68" rx="14" stroke="var(--border-default)" stroke-width="3" fill="var(--surface-2)"/>
              <line x1="36" y1="48" x2="84" y2="48" stroke="var(--needs-start)" stroke-width="4" stroke-linecap="round"/>
              <line x1="36" y1="62" x2="70" y2="62" stroke="var(--border-default)" stroke-width="4" stroke-linecap="round"/>
              <circle cx="84" cy="78" r="16" fill="var(--surface-1)" stroke="var(--savings-start)" stroke-width="3"/>
              <path d="M78 78h12M84 72v12" stroke="var(--savings-start)" stroke-width="2.5" stroke-linecap="round"/>
            </svg>
            <h3 class="card-title">Tidak ada transaksi ditemukan</h3>
            <p class="text-xs text-muted">Ubah filter pencarianmu atau catat transaksi baru.</p>
            <button type="button" class="btn btn-primary btn-sm" data-action="open-tx-modal">+ Catat Transaksi</button>
          </div>
        `}
      </div>
    </div>
  `;
}

export function renderSavingsView(container, state, summary) {
  const pace = calculateMonthlySavingsPace(state.transactions, state.ratios);
  const availableSavings = summary.pots.savings.balance;

  container.innerHTML = `
    <div class="view-section" style="display:flex; flex-direction:column; gap: var(--space-6);">
      <section class="summary-mini-grid">
        <div class="card">
          <div class="text-xs text-muted">Saldo Pos Savings (${escapeHtml(formatMonthYearID(state.period))})</div>
          <div class="text-2xl font-bold tabular-nums ${availableSavings < 0 ? 'is-negative' : ''}" style="margin-top:6px; color:${availableSavings < 0 ? 'var(--status-danger-text)' : 'var(--savings-text)'};">
            ${escapeHtml(formatRupiah(availableSavings))}
          </div>
        </div>
        <div class="card">
          <div class="text-xs text-muted">Total Disetor ke Target</div>
          <div class="text-2xl font-bold tabular-nums" style="margin-top:6px;">
            ${escapeHtml(formatRupiah(summary.totalDepositedToTargets))}
          </div>
        </div>
        <div class="card">
          <div class="text-xs text-muted">Pace Tabungan / Bulan</div>
          <div class="text-2xl font-bold tabular-nums" style="margin-top:6px;">
            ${escapeHtml(formatRupiah(pace))}
          </div>
        </div>
      </section>

      <div class="card-header" style="margin-bottom:0;">
        <div>
          <h2 class="text-lg font-bold">Target Tabungan Impian</h2>
          <p class="text-xs text-muted">Alokasikan saldo pos Savings ke target spesifikmu</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" data-action="open-target-modal">
          ${icon('plus', 16)} Target Baru
        </button>
      </div>

      ${state.savingsTargets.length > 0 ? `
        <section class="grid targets-grid">
          ${state.savingsTargets.map((target) => {
    const prog = calculateTargetProgress(target, state.savingsDeposits, pace);
    return `
              <article class="card target-card ${prog.isAchieved ? 'target-achieved' : ''}">
                <div class="card-header" style="margin-bottom:0;">
                  <div>
                    <h3 class="card-title">${escapeHtml(target.name)}</h3>
                    <p class="card-subtitle">Deadline: ${escapeHtml(formatDateID(target.deadline))}</p>
                  </div>
                  <span class="badge ${prog.isAchieved ? 'badge--safe' : 'badge--savings'}">${prog.percent}%</span>
                </div>

                <div>
                  <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:8px;">
                    <span class="text-xl font-bold tabular-nums">${escapeHtml(formatRupiah(prog.savedAmount))}</span>
                    <span class="text-xs text-muted tabular-nums">dari ${escapeHtml(formatRupiah(target.targetAmount))}</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill progress-fill--safe" data-progress-width="${prog.percent}%"></div>
                  </div>
                </div>

                <div class="pace-pill">${escapeHtml(prog.estimateText)}</div>

                <div style="display:flex; gap:8px; justify-content:space-between; margin-top:auto;">
                  <button type="button" class="btn btn-primary btn-sm" style="flex:1;" data-action="open-deposit-modal" data-target-id="${escapeHtml(target.id)}" ${prog.isAchieved ? 'disabled' : ''}>
                    ${prog.isAchieved ? 'Target Tercapai' : 'Setor Dana'}
                  </button>
                  <button type="button" class="btn btn-icon" data-action="delete-target" data-target-id="${escapeHtml(target.id)}" aria-label="Hapus target" title="Hapus target">
                    ${icon('trash', 16)}
                  </button>
                </div>
              </article>
            `;
  }).join('')}
        </section>
      ` : `
        <div class="card empty-state">
          ${icon('target', 48)}
          <h3 class="card-title">Belum Ada Target Tabungan</h3>
          <p class="text-xs text-muted">Buat target seperti Dana Darurat, Gadget Baru, atau Liburan untuk melacak progres tabunganmu.</p>
          <button type="button" class="btn btn-primary btn-sm" data-action="open-target-modal">+ Buat Target Pertama</button>
        </div>
      `}
    </div>
  `;

  runProgressAnimations(container);
}

export function renderReportsView(container, state, summary, health, series) {
  const breakdown = calculateCategoryBreakdown(state.transactions, state.period);
  const maxCat = Math.max(1, ...breakdown.map((b) => b.amount));

  container.innerHTML = `
    <div class="view-section" style="display:flex; flex-direction:column; gap: var(--space-6);">
      <section class="summary-mini-grid">
        <div class="card">
          <div class="text-xs text-muted">Arus Kas Bersih (${escapeHtml(formatMonthYearID(state.period))})</div>
          <div class="text-2xl font-bold tabular-nums" style="margin-top:6px; color:${summary.netCashflow >= 0 ? 'var(--savings-text)' : 'var(--status-danger-text)'};">
            ${escapeHtml(formatRupiah(summary.netCashflow))}
          </div>
        </div>
        <div class="card">
          <div class="text-xs text-muted">Skor Kepatuhan 50/30/20</div>
          <div class="text-2xl font-bold tabular-nums" style="margin-top:6px;">${health.score} / 100</div>
        </div>
        <div class="card">
          <div class="text-xs text-muted">Jumlah Transaksi</div>
          <div class="text-2xl font-bold tabular-nums" style="margin-top:6px;">${summary.txCount} catatan</div>
        </div>
      </section>

      <section class="grid charts-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Pemasukan vs Pengeluaran</h2>
              <p class="card-subtitle">Rekap bulanan 6 bulan terakhir</p>
            </div>
          </div>
          <div class="chart-container" id="rep-bar-chart"></div>
        </div>
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Tren Pengeluaran</h2>
              <p class="card-subtitle">Garis pergerakan belanja 6 bulan</p>
            </div>
          </div>
          <div class="chart-container" id="rep-line-chart"></div>
        </div>
      </section>

      <section class="grid bottom-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Pengeluaran per Kategori</h2>
              <p class="card-subtitle">${escapeHtml(formatMonthYearID(state.period))}</p>
            </div>
          </div>
          ${breakdown.length > 0 ? `
            <div class="form-stack">
              ${breakdown.map((item) => {
    const pct = Math.round((item.amount / maxCat) * 100);
    const colorClass = item.pot === 'needs' ? 'var(--needs-start)' : 'var(--wants-end)';
    return `
                  <div>
                    <div style="display:flex; justify-content:space-between; font-size:13px; margin-bottom:6px;">
                      <span class="font-semibold">${escapeHtml(item.category)} <span class="badge badge--${item.pot}">${escapeHtml(POT_META[item.pot].shortName)}</span></span>
                      <span class="font-bold tabular-nums">${escapeHtml(formatRupiah(item.amount))}</span>
                    </div>
                    <div class="progress-track">
                      <div class="progress-fill" style="background:${colorClass};" data-progress-width="${pct}%"></div>
                    </div>
                  </div>
                `;
  }).join('')}
            </div>
          ` : `<p class="text-sm text-muted">Belum ada pengeluaran pada periode ini.</p>`}
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Proporsi Alokasi</h2>
              <p class="card-subtitle">${escapeHtml(formatMonthYearID(state.period))}</p>
            </div>
          </div>
          <div class="chart-container" id="rep-donut-chart"></div>
        </div>
      </section>
    </div>
  `;

  renderBarChart(container.querySelector('#rep-bar-chart'), series);
  renderLineChart(container.querySelector('#rep-line-chart'), series);
  renderDonutChart(container.querySelector('#rep-donut-chart'), summary.pots, summary.totalIncome);
  runProgressAnimations(container);
}

export function renderSettingsView(container, state) {
  const { ratios } = state;

  container.innerHTML = `
    <div class="view-section grid settings-grid">
      <!-- Ratio 50/30/20 Settings -->
      <section class="card form-stack">
        <div class="card-header" style="margin-bottom:0;">
          <div>
            <h2 class="card-title">Rasio Pembagian Otomatis</h2>
            <p class="card-subtitle">Atur persentase pemisahan pemasukan ke 3 pos</p>
          </div>
          <span class="badge badge--safe" id="ratio-total-badge">Total: 100%</span>
        </div>

        <div class="quick-chips" role="group" aria-label="Preset rasio">
          ${RATIO_PRESETS.map((p) => `
            <button type="button" class="chip-btn ${ratios.preset === p.id ? 'is-active' : ''}" data-preset="${p.id}" style="${ratios.preset === p.id ? 'background:var(--needs-soft);border-color:var(--needs-start);color:var(--needs-text);' : ''}">
              ${escapeHtml(p.id)}
            </button>
          `).join('')}
          <button type="button" class="chip-btn" data-preset="custom" style="${ratios.preset === 'custom' ? 'background:var(--needs-soft);border-color:var(--needs-start);color:var(--needs-text);' : ''}">
            Custom
          </button>
        </div>

        <div class="slider-group">
          <div class="slider-row">
            <div class="slider-head">
              <span style="color:var(--needs-text)">Needs (Kebutuhan)</span>
              <span class="tabular-nums" id="val-needs">${ratios.needs}%</span>
            </div>
            <input id="slider-needs" class="range-slider range-slider--needs" type="range" min="0" max="100" value="${ratios.needs}" />
          </div>

          <div class="slider-row">
            <div class="slider-head">
              <span style="color:var(--wants-text)">Wants (Keinginan)</span>
              <span class="tabular-nums" id="val-wants">${ratios.wants}%</span>
            </div>
            <input id="slider-wants" class="range-slider range-slider--wants" type="range" min="0" max="100" value="${ratios.wants}" />
          </div>

          <div class="slider-row">
            <div class="slider-head">
              <span style="color:var(--savings-text)">Savings (Tabungan)</span>
              <span class="tabular-nums" id="val-savings">${ratios.savings}%</span>
            </div>
            <input id="slider-savings" class="range-slider range-slider--savings" type="range" min="0" max="100" value="${ratios.savings}" />
          </div>
        </div>

        <p id="ratio-validation-msg" class="text-xs text-muted">Total harus tepat 100% agar dapat disimpan.</p>

        <div style="display:flex; gap:10px; justify-content:flex-end;">
          <button type="button" class="btn btn-primary" id="save-ratios-btn">Simpan Persentase</button>
        </div>
      </section>

      <!-- Appearance & Data Management -->
      <section class="card form-stack">
        <div class="card-header" style="margin-bottom:0;">
          <div>
            <h2 class="card-title">Tampilan & Utilitas Data</h2>
            <p class="card-subtitle">Tema, data demo, backup JSON/CSV, dan reset</p>
          </div>
        </div>

        <div style="display:flex; align-items:center; justify-content:space-between; padding:12px 14px; border-radius:12px; background:var(--surface-2); border:1px solid var(--border-subtle);">
          <div>
            <div class="font-bold text-sm">Mode Tampilan</div>
            <div class="text-xs text-muted">Saat ini: ${state.theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-action="toggle-theme">
            ${icon(state.theme === 'dark' ? 'sun' : 'moon', 15)}
            <span>Ganti ke ${state.theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        </div>

        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap:10px;">
          <button type="button" class="btn btn-secondary" data-action="load-demo">
            ${icon('sparkles', 16)} Load Demo Data
          </button>
          <button type="button" class="btn btn-secondary" data-action="export-csv">
            ${icon('download', 16)} Export CSV
          </button>
          <button type="button" class="btn btn-secondary" data-action="export-json">
            ${icon('download', 16)} Backup JSON
          </button>
          <label class="btn btn-secondary" style="cursor:pointer;">
            ${icon('upload', 16)} Import JSON
            <input type="file" id="import-json-input" accept="application/json,.json" class="sr-only" />
          </label>
        </div>

        <div style="padding-top:12px; border-top:1px solid var(--border-subtle); display:flex; align-items:center; justify-content:space-between; gap:12px;">
          <div>
            <div class="font-bold text-sm" style="color:var(--status-danger-text);">Zona Berbahaya</div>
            <div class="text-xs text-muted">Hapus seluruh transaksi dan target tabungan</div>
          </div>
          <button type="button" class="btn btn-danger btn-sm" data-action="reset-all-data">Reset Semua Data</button>
        </div>
      </section>
    </div>
  `;

  // Wire 3-way slider validation
  const sN = container.querySelector('#slider-needs');
  const sW = container.querySelector('#slider-wants');
  const sS = container.querySelector('#slider-savings');
  const vN = container.querySelector('#val-needs');
  const vW = container.querySelector('#val-wants');
  const vS = container.querySelector('#val-savings');
  const badge = container.querySelector('#ratio-total-badge');
  const msg = container.querySelector('#ratio-validation-msg');
  const saveBtn = container.querySelector('#save-ratios-btn');
  let selectedPreset = ratios.preset || 'custom';

  const syncRatioUI = () => {
    const r = {
      needs: Number(sN.value),
      wants: Number(sW.value),
      savings: Number(sS.value)
    };
    vN.textContent = `${r.needs}%`;
    vW.textContent = `${r.wants}%`;
    vS.textContent = `${r.savings}%`;

    const check = validateRatios(r);
    badge.textContent = `Total: ${check.total}%`;
    badge.className = `badge ${check.valid ? 'badge--safe' : 'badge--danger'}`;
    msg.textContent = check.valid ? 'Siap disimpan! Total tepat 100%.' : check.error;
    msg.style.color = check.valid ? 'var(--status-safe-text)' : 'var(--status-danger-text)';
    saveBtn.disabled = !check.valid;

    container.querySelectorAll('[data-preset]').forEach((btn) => {
      const isActive = btn.getAttribute('data-preset') === selectedPreset;
      btn.style.background = isActive ? 'var(--needs-soft)' : '';
      btn.style.borderColor = isActive ? 'var(--needs-start)' : '';
      btn.style.color = isActive ? 'var(--needs-text)' : '';
    });
  };

  [sN, sW, sS].forEach((slider) => {
    slider.addEventListener('input', () => {
      selectedPreset = 'custom';
      syncRatioUI();
    });
  });

  container.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-preset');
      selectedPreset = id;
      const found = RATIO_PRESETS.find((p) => p.id === id);
      if (found) {
        sN.value = found.needs;
        sW.value = found.wants;
        sS.value = found.savings;
      }
      syncRatioUI();
    });
  });

  saveBtn.addEventListener('click', () => {
    const res = container.dispatchEvent(new CustomEvent('dompetku:save-ratios', {
      bubbles: true,
      detail: {
        needs: Number(sN.value),
        wants: Number(sW.value),
        savings: Number(sS.value),
        preset: selectedPreset
      }
    }));
    void res;
  });

  syncRatioUI();
}

/* ==========================================================================
   Auth Screen, Sync Pill, Guest Banner, User Menu & Cloud Migration Modal
   ========================================================================== */

function getSafePhotoUrl(url) {
  if (typeof url !== 'string') return null;
  return url.startsWith('https://') || url.startsWith('http://') ? url : null;
}

function getInitials(name, email) {
  const src = String(name || email || 'D').trim();
  const parts = src.split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return src.slice(0, 2).toUpperCase();
}

export function renderSyncPill(syncStatus) {
  const labels = {
    synced: 'Tersinkron ✓',
    syncing: 'Menyimpan…',
    offline: 'Offline',
    error: 'Gagal Sinkron',
    local: 'Mode Lokal'
  };
  const label = labels[syncStatus] || labels.local;
  return `
    <span class="sync-pill sync-pill--${escapeHtml(syncStatus)}" title="Status sinkronisasi data">
      <span class="sync-dot" aria-hidden="true"></span>
      <span>${escapeHtml(label)}</span>
    </span>
  `;
}

export function renderGuestBanner(isGuest) {
  if (!isGuest) return '';
  return `
    <div class="guest-banner" role="region" aria-label="Mode Tamu">
      <div>
        <strong>Mode Tamu aktif</strong> — datamu hanya tersimpan di browser ini. Masuk untuk simpan datamu di cloud dan sinkron antar perangkat.
      </div>
      <button type="button" class="btn btn-primary btn-sm" data-action="enter-auth">
        Masuk / Daftar
      </button>
    </div>
  `;
}

export function renderSidebarUserCard({ user, isGuest }) {
  if (isGuest || !user) {
    return `
      <div class="user-menu-wrap">
        <button type="button" class="user-card-btn" data-action="enter-auth">
          <div class="user-avatar" aria-hidden="true">${icon('user', 16)}</div>
          <div class="user-meta">
            <div class="user-name">Mode Tamu</div>
            <div class="user-email">Masuk untuk sinkron cloud</div>
          </div>
        </button>
      </div>
    `;
  }

  const photo = getSafePhotoUrl(user.photoURL);
  const name = user.displayName || user.email?.split('@')[0] || 'Pengguna';
  const email = user.email || '';

  return `
    <div class="user-menu-wrap">
      <div class="user-popover" id="sidebar-user-popover" hidden>
        <button type="button" class="user-popover-item" data-action="open-profile-modal">
          ${icon('user', 14)} <span>Profil Akun</span>
        </button>
        <button type="button" class="user-popover-item" data-navigate="pengaturan">
          ${icon('settings', 14)} <span>Pengaturan</span>
        </button>
        <button type="button" class="user-popover-item user-popover-item--danger" data-action="logout">
          ${icon('logout', 14)} <span>Keluar</span>
        </button>
      </div>

      <button type="button" class="user-card-btn" id="sidebar-user-trigger" data-action="toggle-user-menu" aria-haspopup="menu" aria-expanded="false">
        <div class="user-avatar">
          ${photo ? `<img src="${escapeHtml(photo)}" alt="Avatar" referrerpolicy="no-referrer" />` : escapeHtml(getInitials(name, email))}
        </div>
        <div class="user-meta">
          <div class="user-name">${escapeHtml(name)}</div>
          <div class="user-email">${escapeHtml(email)}</div>
        </div>
      </button>
    </div>
  `;
}

/**
 * Render halaman Login / Daftar / Lupa Password + opsi Mode Tamu.
 */
export function renderAuthScreen(container, {
  firebaseConfigured,
  onGoogleLogin,
  onEmailLogin,
  onEmailRegister,
  onForgotPassword,
  onGuestContinue
}) {
  let mode = 'login';
  let busy = false;
  let errorMsg = '';
  let infoMsg = '';

  const googleLogoSvg = `
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"/>
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.37 24 12 24Z"/>
      <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"/>
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"/>
    </svg>
  `;

  container.innerHTML = `
    <div class="auth-screen">
      <div class="auth-card">
        <div class="auth-header">
          <div class="brand-mark" style="width:44px;height:44px;border-radius:14px;" aria-hidden="true">
            ${icon('wallet', 22)}
          </div>
          <div>
            <h1 style="font-size:1.35rem;font-weight:800;letter-spacing:-0.02em;">DompetKu</h1>
            <p class="text-xs text-muted">Atur gaji 50/30/20 & sinkron cloud otomatis</p>
          </div>
        </div>

        ${!firebaseConfigured ? `
          <div class="form-info-inline">
            <strong>Firebase belum dikonfigurasi.</strong> Isi kredensial project Anda di <code>js/firebase-config.js</code> untuk mengaktifkan Login & Cloud Sync, atau coba langsung dengan <strong>Mode Tamu</strong> di bawah.
          </div>
        ` : ''}

        <div id="auth-dynamic-body"></div>

        <div class="auth-divider">atau coba tanpa akun</div>

        <button type="button" class="btn btn-secondary" id="auth-guest-btn">
          Lanjutkan sebagai Tamu (Lokal)
        </button>
      </div>
    </div>
  `;

  container.querySelector('#auth-guest-btn')?.addEventListener('click', () => {
    onGuestContinue();
  });

  const bodySlot = container.querySelector('#auth-dynamic-body');

  const render = () => {
    bodySlot.innerHTML = `
      <div class="form-stack auth-panel-enter">
        <div class="segmented" role="tablist" aria-label="Mode autentikasi">
          <button type="button" class="segmented-btn ${mode === 'login' ? 'is-active' : ''}" data-auth-mode="login">Masuk</button>
          <button type="button" class="segmented-btn ${mode === 'register' ? 'is-active' : ''}" data-auth-mode="register">Daftar</button>
        </div>

        ${mode !== 'forgot' ? `
          <button type="button" class="btn btn-google" id="auth-google-btn" ${busy || !firebaseConfigured ? 'disabled' : ''}>
            ${busy ? '<span class="btn-spinner"></span>' : googleLogoSvg}
            <span>Masuk dengan Google</span>
          </button>
          <div class="auth-divider">atau dengan email</div>
        ` : ''}

        <form id="auth-form" class="form-stack" novalidate>
          ${mode === 'register' ? `
            <div class="form-group">
              <label class="form-label" for="auth-name">Nama Lengkap</label>
              <input id="auth-name" type="text" class="input" maxlength="60" placeholder="Contoh: Raka Pratama" required />
            </div>
          ` : ''}

          <div class="form-group">
            <label class="form-label" for="auth-email">Alamat Email</label>
            <input id="auth-email" type="email" class="input" autocomplete="email" placeholder="nama@email.com" required />
          </div>

          ${mode !== 'forgot' ? `
            <div class="form-group">
              <label class="form-label" for="auth-password">
                <span>Kata Sandi</span>
                ${mode === 'login' ? `<button type="button" class="text-xs" style="color:var(--needs-text);font-weight:600;" data-auth-mode="forgot">Lupa sandi?</button>` : ''}
              </label>
              <input id="auth-password" type="password" class="input" autocomplete="${mode === 'register' ? 'new-password' : 'current-password'}" placeholder="Minimal 6 karakter" required />
            </div>
          ` : ''}

          ${errorMsg ? `<div class="form-error-inline" role="alert">${escapeHtml(errorMsg)}</div>` : ''}
          ${infoMsg ? `<div class="form-info-inline" role="status">${escapeHtml(infoMsg)}</div>` : ''}

          <button type="submit" class="btn btn-primary" id="auth-submit-btn" ${busy || !firebaseConfigured ? 'disabled' : ''}>
            ${busy ? '<span class="btn-spinner"></span>' : ''}
            <span>${mode === 'login' ? 'Masuk ke Akun' : mode === 'register' ? 'Buat Akun Gratis' : 'Kirim Link Reset Sandi'}</span>
          </button>

          ${mode === 'forgot' ? `
            <button type="button" class="btn btn-ghost btn-sm" data-auth-mode="login">← Kembali ke halaman Masuk</button>
          ` : ''}
        </form>
      </div>
    `;

    bodySlot.querySelectorAll('[data-auth-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        mode = btn.getAttribute('data-auth-mode');
        errorMsg = '';
        infoMsg = '';
        render();
      });
    });

    bodySlot.querySelector('#auth-google-btn')?.addEventListener('click', async () => {
      errorMsg = '';
      infoMsg = '';
      busy = true;
      render();
      try {
        await onGoogleLogin();
      } catch (err) {
        errorMsg = err?.message || 'Gagal masuk dengan Google.';
        busy = false;
        render();
      }
    });

    bodySlot.querySelector('#auth-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorMsg = '';
      infoMsg = '';

      const email = bodySlot.querySelector('#auth-email')?.value.trim() || '';
      const password = bodySlot.querySelector('#auth-password')?.value || '';
      const name = bodySlot.querySelector('#auth-name')?.value.trim() || '';

      if (!email || !email.includes('@')) {
        errorMsg = 'Masukkan alamat email yang valid.';
        render();
        return;
      }
      if (mode === 'register' && !name) {
        errorMsg = 'Nama lengkap wajib diisi.';
        render();
        return;
      }
      if (mode !== 'forgot' && password.length < 6) {
        errorMsg = 'Kata sandi minimal 6 karakter.';
        render();
        return;
      }

      busy = true;
      render();
      try {
        if (mode === 'login') {
          await onEmailLogin({ email, password });
        } else if (mode === 'register') {
          await onEmailRegister({ name, email, password });
        } else {
          await onForgotPassword(email);
          busy = false;
          infoMsg = 'Link reset kata sandi telah dikirim ke email kamu. Cek kotak masuk atau folder spam.';
          render();
        }
      } catch (err) {
        errorMsg = err?.message || 'Autentikasi gagal.';
        busy = false;
        render();
      }
    });
  };

  render();
}

export function openProfileModal({ user, isGuest, syncStatus, onSaveName, onLogout, onOpenAuth }) {
  if (isGuest || !user) {
    const html = `
      <div class="modal-header">
        <h2 class="modal-title">Akun Pengguna</h2>
        <button type="button" class="btn btn-icon" data-close-modal aria-label="Tutup">${icon('close', 18)}</button>
      </div>
      <p class="text-sm text-secondary" style="margin-bottom:16px;">
        Saat ini kamu menggunakan <strong>Mode Tamu</strong>. Data hanya tersimpan di browser perangkat ini. Masuk atau daftar akun gratis untuk mengaktifkan sinkronisasi cloud antar perangkat.
      </p>
      <div style="display:flex; gap:10px; justify-content:flex-end;">
        <button type="button" class="btn btn-secondary" data-close-modal>Tutup</button>
        <button type="button" class="btn btn-primary" id="profile-login-btn">Masuk / Daftar</button>
      </div>
    `;
    openModal(html, (root) => {
      root.querySelector('#profile-login-btn').addEventListener('click', () => {
        closeModal();
        onOpenAuth();
      });
    });
    return;
  }

  const name = user.displayName || user.email?.split('@')[0] || 'Pengguna';
  const html = `
    <div class="modal-header">
      <h2 class="modal-title">Profil Akun</h2>
      <button type="button" class="btn btn-icon" data-close-modal aria-label="Tutup">${icon('close', 18)}</button>
    </div>

    <form id="profile-form" class="form-stack">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:12px;">
        <span class="text-xs text-muted">Status Cloud</span>
        ${renderSyncPill(syncStatus)}
      </div>

      <div class="form-group">
        <label class="form-label" for="profile-name">Nama Tampilan</label>
        <input id="profile-name" class="input" type="text" maxlength="60" value="${escapeHtml(name)}" required />
      </div>

      <div class="form-group">
        <label class="form-label" for="profile-email">Email Terdaftar</label>
        <input id="profile-email" class="input" type="text" value="${escapeHtml(user.email || '-')}" disabled />
      </div>

      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding-top:8px;">
        <button type="button" class="btn btn-danger btn-sm" id="profile-logout-btn">
          ${icon('logout', 15)} Keluar
        </button>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn btn-secondary" data-close-modal>Tutup</button>
          <button type="submit" class="btn btn-primary">Simpan Nama</button>
        </div>
      </div>
    </form>
  `;

  openModal(html, (root) => {
    root.querySelector('#profile-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const newName = root.querySelector('#profile-name').value.trim();
      if (!newName) return;
      await onSaveName(newName);
      closeModal();
    });

    root.querySelector('#profile-logout-btn').addEventListener('click', async () => {
      closeModal();
      await onLogout();
    });
  });
}

export function openMigrationModal({ txCount, goalCount, onMigrate, onSkip }) {
  const html = `
    <div class="modal-header">
      <div>
        <h2 class="modal-title">Pindahkan Data Lokal ke Akunmu?</h2>
        <p class="text-xs text-muted">Ditemukan data Mode Tamu di browser ini</p>
      </div>
      <button type="button" class="btn btn-icon" data-close-modal aria-label="Tutup">${icon('close', 18)}</button>
    </div>

    <div class="pace-pill" style="margin-bottom:16px;">
      Tersedia <strong>${txCount} transaksi</strong> dan <strong>${goalCount} target tabungan</strong> di penyimpanan lokal. Pindahkan ke akun cloud agar bisa diakses dari semua perangkatmu?
    </div>

    <div id="mig-actions" style="display:flex; gap:10px; justify-content:flex-end;">
      <button type="button" class="btn btn-secondary" id="mig-skip-btn">Jangan Sekarang</button>
      <button type="button" class="btn btn-primary" id="mig-confirm-btn">
        ${icon('cloud', 16)} Pindahkan ke Cloud
      </button>
    </div>
  `;

  openModal(html, (root) => {
    root.querySelector('#mig-skip-btn').addEventListener('click', () => {
      onSkip();
      closeModal();
    });
    root.querySelector('#mig-confirm-btn').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.innerHTML = '<span class="btn-spinner"></span> <span>Memindahkan…</span>';
      await onMigrate();
      closeModal();
    });
  });
}
