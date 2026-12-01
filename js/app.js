/**
 * DompetKu — Application Entry Point, Auth Route Guard, PWA & Event Delegation
 */

import {
  loginWithEmail,
  loginWithGoogle,
  logoutUser,
  registerWithEmail,
  sendPasswordReset,
  subscribeAuthState,
  updateAuthDisplayName
} from './auth.js';
import {
  calculateHealthScore,
  calculateMonthlySeries,
  calculateMonthlySavingsPace,
  calculateSummary,
  calculateTargetProgress
} from './calculator.js';
import { store } from './store.js';

import {
  closeModal,
  icon,
  launchConfetti,
  openAllocationRevealModal,
  openConfirmModal,
  openDepositModal,
  openDoubleResetModal,
  openMigrationModal,
  openProfileModal,
  openTargetModal,
  openTransactionModal,
  renderAuthScreen,
  renderDashboardView,
  renderGuestBanner,
  renderPeriodControls,
  renderReportsView,
  renderSavingsView,
  renderSettingsView,
  renderSidebarUserCard,
  renderSyncPill,
  renderTransactionsView,
  showToast,
  triggerRipple
} from './ui.js';
import {
  buildCsvContent,
  debounce,
  getCurrentMonthKey,
  getTodayISO,
  shiftMonthKey
} from './utils.js';

// Motion is loaded dynamically so the finance app still works if a CDN is unavailable.
let gsap = null;
let ScrollTrigger = null;
let Lenis = null;
let lenis = null;
let pageAnimationContext = null;
let pageAnimationRequest = 0;

const motionLibrariesReady = (async () => {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    const [gsapModule, scrollModule, lenisModule] = await Promise.all([
      import('https://cdn.jsdelivr.net/npm/gsap@3.13.0/+esm'),
      import('https://cdn.jsdelivr.net/npm/gsap@3.13.0/ScrollTrigger/+esm'),
      import('https://cdn.jsdelivr.net/npm/lenis@1.2.3/+esm')
    ]);
    gsap = gsapModule.gsap || gsapModule.default?.gsap || gsapModule.default;
    ScrollTrigger = scrollModule.ScrollTrigger || scrollModule.default?.ScrollTrigger;
    Lenis = lenisModule.default || lenisModule.Lenis;
    if (!gsap || !ScrollTrigger || !Lenis) throw new Error('Library animasi tidak tersedia.');

    gsap.registerPlugin(ScrollTrigger);
    lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      touchMultiplier: 1.15,
      wheelMultiplier: 0.9,
      anchors: true
    });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    return true;
  } catch (error) {
    console.warn('Animasi tambahan tidak dapat dimuat; aplikasi berjalan dengan transisi CSS.', error);
    return false;
  }
})();

const ROUTE_META = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Ringkasan alokasi 50/30/20 dan arus kas kamu'
  },
  transaksi: {
    title: 'Riwayat Transaksi',
    subtitle: 'Cari, filter, edit, dan kelola seluruh transaksi'
  },
  tabungan: {
    title: 'Tabungan & Target',
    subtitle: 'Pantau pos Savings dan wujudkan target impianmu'
  },
  laporan: {
    title: 'Laporan Analitik',
    subtitle: 'Evaluasi pola pengeluaran dan kesehatan finansial'
  },
  pengaturan: {
    title: 'Pengaturan',
    subtitle: 'Atur rasio 50/30/20, tema, dan cadangan data'
  }
};

let currentRoute = 'dashboard';
let firebaseReady = false;
let authResolved = false;
let migrationPromptedForUid = null;
let activeScreenToken = 0;

function prefersReducedMotion() {
  return typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function waitMs(ms) {
  if (ms <= 0 || prefersReducedMotion()) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function smoothScrollToTop() {
  if (lenis && !prefersReducedMotion()) {
    lenis.scrollTo(0, { duration: 0.75, immediate: false });
    return;
  }
  if (window.scrollY <= 4) return;
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

function splitHeadingIntoWords(heading) {
  if (!heading || heading.dataset.wordsSplit === 'true') return [];
  const label = heading.textContent.trim();
  if (!label) return [];
  heading.setAttribute('aria-label', label);
  heading.replaceChildren();
  const words = label.split(/\s+/);
  words.forEach((word, index) => {
    const span = document.createElement('span');
    span.className = 'word-reveal';
    span.setAttribute('aria-hidden', 'true');
    span.textContent = word;
    heading.appendChild(span);
    if (index < words.length - 1) heading.appendChild(document.createTextNode(' '));
  });
  heading.dataset.wordsSplit = 'true';
  return Array.from(heading.querySelectorAll('.word-reveal'));
}

function animateRenderedPage() {
  const requestId = ++pageAnimationRequest;
  motionLibrariesReady.then((ready) => {
    if (requestId !== pageAnimationRequest) return;
    const viewRoot = document.getElementById('app-view');
    if (!viewRoot || !viewRoot.isConnected) return;

    if (!ready || !gsap) {
      if (!prefersReducedMotion()) {
        viewRoot.classList.add('is-entering');
        requestAnimationFrame(() => requestAnimationFrame(() => viewRoot.classList.remove('is-entering')));
      }
      return;
    }

    pageAnimationContext?.revert();
    pageAnimationContext = gsap.context(() => {
      gsap.fromTo(viewRoot,
        { autoAlpha: 0, y: 10 },
        { autoAlpha: 1, y: 0, duration: 0.48, ease: 'power2.out', clearProps: 'opacity,visibility,transform' }
      );

      const headerTitle = document.getElementById('header-page-title');
      if (headerTitle) {
        const headerWords = splitHeadingIntoWords(headerTitle);
        if (headerWords.length) gsap.fromTo(headerWords,
          { yPercent: 115, autoAlpha: 0 },
          { yPercent: 0, autoAlpha: 1, duration: 0.52, stagger: 0.055, ease: 'power3.out' }
        );
      }

      const headings = viewRoot.querySelectorAll('.card-title, .main-content h2.text-lg, .main-content h3.text-lg');
      headings.forEach((heading) => {
        const words = splitHeadingIntoWords(heading);
        if (!words.length) return;
        gsap.fromTo(words,
          { yPercent: 115, autoAlpha: 0 },
          { yPercent: 0, autoAlpha: 1, duration: 0.58, stagger: 0.045, ease: 'power3.out',
            scrollTrigger: { trigger: heading, start: 'top 91%', once: true } }
        );
      });

      const cards = viewRoot.querySelectorAll('.card, .hero-card, .pot-card');
      cards.forEach((card) => card.classList.add('card-interactive'));
      cards.forEach((card) => {
        gsap.fromTo(card,
          { autoAlpha: 0, y: 22 },
          { autoAlpha: 1, y: 0, duration: 0.62, ease: 'power2.out',
            scrollTrigger: { trigger: card, start: 'top 92%', once: true } }
        );
      });
    }, viewRoot);

    requestAnimationFrame(() => ScrollTrigger.refresh());
  });
}

const txFilters = {
  query: '',
  type: 'all',
  pot: 'all',
  category: 'all',
  dateFrom: '',
  dateTo: '',
  sort: 'newest',
  respectPeriod: true
};

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', theme === 'light' ? '#F5F7FB' : '#0B0F1A');
  }
  const toggleBtn = document.getElementById('theme-toggle-btn');
  if (toggleBtn && toggleBtn.dataset.themeIcon !== theme) {
    toggleBtn.dataset.themeIcon = theme;
    toggleBtn.innerHTML = icon(theme === 'dark' ? 'sun' : 'moon', 18);
  }
}

async function navigate(route) {
  if (!ROUTE_META[route]) return;
  if (route === currentRoute) {
    smoothScrollToTop();
    return;
  }

  currentRoute = route;
  document.querySelectorAll('[data-route]').forEach((el) => {
    el.classList.toggle('is-active', el.getAttribute('data-route') === currentRoute);
  });
  const meta = ROUTE_META[currentRoute];
  const headerTitle = document.getElementById('header-page-title');
  headerTitle.textContent = meta.title;
  delete headerTitle.dataset.wordsSplit;
  headerTitle.removeAttribute('aria-label');
  document.getElementById('header-page-subtitle').textContent = meta.subtitle;

  smoothScrollToTop();
  renderApp();
  animateRenderedPage();
}

function getDerivedData(state) {
  const summary = calculateSummary(
    state.transactions,
    state.savingsDeposits,
    state.period,
    state.ratios
  );
  const health = calculateHealthScore(summary, state.ratios);
  const anchorMonth = state.period === 'all' ? getCurrentMonthKey() : state.period;
  const series = calculateMonthlySeries(state.transactions, anchorMonth, 6);
  return { summary, health, series };
}

function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Route Guard dengan cross-fade lembut antara Splash, Auth Screen, dan App Shell.
 */
async function updateRouteGuardUI() {
  const splash = document.getElementById('auth-splash');
  const authScreen = document.getElementById('auth-screen');
  const appShell = document.getElementById('app-shell');
  if (!authResolved) return;

  const token = ++activeScreenToken;
  const canEnterApp = Boolean(store.user) || store.isGuest;
  const targetEl = canEnterApp ? appShell : authScreen;
  const otherEl = canEnterApp ? authScreen : appShell;

  // Jika target sudah tampil, cukup perbarui isi tanpa kedipan
  const alreadyShowingTarget = targetEl && !targetEl.hidden && (!splash || splash.hidden);
  if (alreadyShowingTarget) {
    if (canEnterApp) { renderApp(); animateRenderedPage(); }
    return;
  }

  // Fade out layar aktif sebelumnya dengan lembut
  const visiblePrevious = [splash, otherEl].filter((el) => el && !el.hidden);
  if (visiblePrevious.length > 0 && !prefersReducedMotion()) {
    visiblePrevious.forEach((el) => el.classList.add('is-screen-fading'));
    await waitMs(180);
    if (token !== activeScreenToken) return;
  }

  if (splash) {
    splash.hidden = true;
    splash.classList.remove('is-screen-fading');
  }

  if (canEnterApp) {
    if (authScreen) {
      authScreen.hidden = true;
      authScreen.classList.remove('is-screen-fading');
      authScreen.innerHTML = '';
    }
    if (appShell) {
      appShell.classList.add('is-screen-fading');
      appShell.hidden = false;
      renderApp();
      animateRenderedPage();
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (token === activeScreenToken) {
            appShell.classList.remove('is-screen-fading');
          }
        });
      });
    }
  } else {
    if (appShell) {
      appShell.hidden = true;
      appShell.classList.remove('is-screen-fading');
    }
    if (authScreen) {
      authScreen.classList.add('is-screen-fading');
      authScreen.hidden = false;
      renderAuthScreen(authScreen, {
        firebaseConfigured: firebaseReady,
        onGoogleLogin: async () => {
          await loginWithGoogle();
        },
        onEmailLogin: async (creds) => {
          await loginWithEmail(creds);
        },
        onEmailRegister: async (creds) => {
          await registerWithEmail(creds);
        },
        onForgotPassword: async (email) => {
          await sendPasswordReset(email);
        },
        onGuestContinue: async () => {
          store.setGuestMode(true);
          await store.useSession(null);
          updateRouteGuardUI();
          showToast({ message: 'Mode Tamu aktif (penyimpanan lokal browser).', type: 'success' });
        }
      });
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (token === activeScreenToken) {
            authScreen.classList.remove('is-screen-fading');
          }
        });
      });
    }
  }
}

function renderApp() {
  const state = store.getState();
  applyTheme(state.theme);

  const appShell = document.getElementById('app-shell');
  if (!appShell || appShell.hidden) return;

  const meta = ROUTE_META[currentRoute];
  const headerTitle = document.getElementById('header-page-title');
  headerTitle.textContent = meta.title;
  delete headerTitle.dataset.wordsSplit;
  headerTitle.removeAttribute('aria-label');
  document.getElementById('header-page-subtitle').textContent = meta.subtitle;

  document.querySelectorAll('[data-route]').forEach((el) => {
    el.classList.toggle('is-active', el.getAttribute('data-route') === currentRoute);
  });

  const periodHtml = renderPeriodControls(state.period);
  const desktopSlot = document.getElementById('period-desktop-slot');
  const mobileSlot = document.getElementById('period-mobile-slot');
  if (desktopSlot) desktopSlot.innerHTML = periodHtml;
  if (mobileSlot) mobileSlot.innerHTML = periodHtml;

  const syncSlot = document.getElementById('sync-pill-slot');
  if (syncSlot) syncSlot.innerHTML = renderSyncPill(store.getSyncStatus());

  const userSlot = document.getElementById('sidebar-user-slot');
  if (userSlot) userSlot.innerHTML = renderSidebarUserCard({ user: store.user, isGuest: store.isGuest });

  const guestBannerSlot = document.getElementById('guest-banner-slot');
  if (guestBannerSlot) guestBannerSlot.innerHTML = renderGuestBanner(store.isGuest);

  const { summary, health, series } = getDerivedData(state);
  const viewRoot = document.getElementById('app-view');
  if (!viewRoot) return;

  if (currentRoute === 'dashboard') {
    renderDashboardView(viewRoot, state, summary, health, series);
  } else if (currentRoute === 'transaksi') {
    renderTransactionsView(viewRoot, state, txFilters);
    bindTransactionFilters(viewRoot);
  } else if (currentRoute === 'tabungan') {
    renderSavingsView(viewRoot, state, summary);
  } else if (currentRoute === 'laporan') {
    renderReportsView(viewRoot, state, summary, health, series);
  } else if (currentRoute === 'pengaturan') {
    renderSettingsView(viewRoot, state);
  }
}

function bindTransactionFilters(viewRoot) {
  const searchEl = viewRoot.querySelector('#tx-search-input');
  const typeEl = viewRoot.querySelector('#filter-type');
  const potEl = viewRoot.querySelector('#filter-pot');
  const catEl = viewRoot.querySelector('#filter-category');
  const sortEl = viewRoot.querySelector('#filter-sort');
  const fromEl = viewRoot.querySelector('#filter-date-from');
  const toEl = viewRoot.querySelector('#filter-date-to');
  const respectEl = viewRoot.querySelector('#filter-respect-period');

  const debouncedSearch = debounce((val) => {
    txFilters.query = val;
    renderApp();
    const refocused = document.getElementById('tx-search-input');
    if (refocused) {
      refocused.focus();
      refocused.setSelectionRange(val.length, val.length);
    }
  }, 220);

  searchEl?.addEventListener('input', (e) => debouncedSearch(e.target.value));
  typeEl?.addEventListener('change', (e) => { txFilters.type = e.target.value; renderApp(); });
  potEl?.addEventListener('change', (e) => { txFilters.pot = e.target.value; renderApp(); });
  catEl?.addEventListener('change', (e) => { txFilters.category = e.target.value; renderApp(); });
  sortEl?.addEventListener('change', (e) => { txFilters.sort = e.target.value; renderApp(); });
  fromEl?.addEventListener('change', (e) => { txFilters.dateFrom = e.target.value; renderApp(); });
  toEl?.addEventListener('change', (e) => { txFilters.dateTo = e.target.value; renderApp(); });
  respectEl?.addEventListener('change', (e) => { txFilters.respectPeriod = e.target.checked; renderApp(); });
}

function handleOpenTransactionModal(editTx = null) {
  const state = store.getState();
  const { summary } = getDerivedData(state);

  openTransactionModal({
    mode: editTx ? 'edit' : 'create',
    tx: editTx,
    ratios: state.ratios,
    pots: summary.pots,
    onSubmit: (payload) => {
      if (editTx) {
        const res = store.updateTransaction(editTx.id, payload);
        if (res.ok) {
          showToast({ message: 'Transaksi berhasil diperbarui & saldo dihitung ulang.', type: 'success' });
        } else if (res.error) {
          showToast({ message: res.error, type: 'warning' });
        }
      } else {
        const res = store.addTransaction(payload);
        if (!res.ok) {
          showToast({ message: res.error || 'Gagal menyimpan transaksi.', type: 'error' });
          return;
        }
        if (payload.type === 'income' && res.transaction) {
          if (state.period !== 'all' && payload.date.slice(0, 7) !== state.period) {
            store.setPeriod(payload.date.slice(0, 7));
          }
          openAllocationRevealModal(res.transaction);
        } else {
          showToast({ message: 'Pengeluaran berhasil dicatat.', type: 'success' });
        }
      }
    }
  });
}

function handleOpenProfileModal() {
  openProfileModal({
    user: store.user,
    isGuest: store.isGuest,
    syncStatus: store.getSyncStatus(),
    onSaveName: async (newName) => {
      try {
        await updateAuthDisplayName(newName);
        store.updateProfileName(newName);
        showToast({ message: 'Nama profil diperbarui.', type: 'success' });
      } catch (err) {
        showToast({ message: err?.message || 'Gagal memperbarui nama.', type: 'error' });
      }
    },
    onLogout: async () => {
      await logoutUser();
      showToast({ message: 'Kamu telah keluar dari akun.', type: 'success' });
    },
    onOpenAuth: () => {
      store.setGuestMode(false);
      updateRouteGuardUI();
    }
  });
}

function maybePromptGuestMigration(user) {
  if (!user || migrationPromptedForUid === user.uid) return;
  const localInfo = store.getLocalGuestSummary();
  if (!localInfo.hasData) return;
  migrationPromptedForUid = user.uid;

  openMigrationModal({
    txCount: localInfo.txCount,
    goalCount: localInfo.goalCount,
    onMigrate: async () => {
      const res = await store.migrateGuestDataToCloud();
      if (res.ok) {
        showToast({
          message: `Berhasil memindahkan ${res.txCount} transaksi & ${res.goalCount} target ke cloud!`,
          type: 'success'
        });
      } else {
        showToast({ message: res.error || 'Migrasi gagal.', type: 'error' });
      }
    },
    onSkip: () => {
      store.dismissGuestMigration();
    }
  });
}

function setupEventDelegation() {
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('.btn');
    if (btn) triggerRipple(btn, e);

    // Tutup popover user jika klik di luar
    const popover = document.getElementById('sidebar-user-popover');
    if (popover && !popover.hidden && !e.target.closest('.user-menu-wrap')) {
      popover.hidden = true;
      document.getElementById('sidebar-user-trigger')?.setAttribute('aria-expanded', 'false');
    }

    const routeBtn = e.target.closest('[data-route]');
    if (routeBtn) {
      navigate(routeBtn.getAttribute('data-route'));
      return;
    }

    const navTrigger = e.target.closest('[data-navigate]');
    if (navTrigger) {
      navigate(navTrigger.getAttribute('data-navigate'));
      return;
    }

    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.getAttribute('data-action');
    const state = store.getState();

    switch (action) {
      case 'toggle-theme': {
        const themeBtn = document.getElementById('theme-toggle-btn');
        if (themeBtn) {
          themeBtn.classList.add('is-theme-switching');
          setTimeout(() => themeBtn.classList.remove('is-theme-switching'), 260);
        }
        store.toggleTheme();
        break;
      }

      case 'toggle-user-menu': {
        const pop = document.getElementById('sidebar-user-popover');
        if (pop) {
          pop.hidden = !pop.hidden;
          actionEl.setAttribute('aria-expanded', String(!pop.hidden));
        }
        break;
      }

      case 'open-profile-modal':
        handleOpenProfileModal();
        break;

      case 'enter-auth':
        store.setGuestMode(false);
        updateRouteGuardUI();
        break;

      case 'logout':
        await logoutUser();
        showToast({ message: 'Berhasil keluar dari akun.', type: 'success' });
        break;

      case 'open-tx-modal':
        handleOpenTransactionModal(null);
        break;

      case 'edit-tx': {
        const id = actionEl.getAttribute('data-id');
        const tx = state.transactions.find((t) => t.id === id);
        if (tx) handleOpenTransactionModal(tx);
        break;
      }

      case 'delete-tx': {
        const id = actionEl.getAttribute('data-id');
        openConfirmModal({
          title: 'Hapus Transaksi?',
          message: 'Saldo pos akan langsung dihitung ulang secara konsisten. Kamu bisa membatalkan penghapusan lewat toast.',
          confirmLabel: 'Hapus',
          onConfirm: () => {
            const res = store.deleteTransaction(id);
            if (res.removed) {
              showToast({
                message: 'Transaksi dihapus.',
                type: 'warning',
                actionLabel: 'Undo',
                onAction: () => {
                  store.undoDeleteTransaction();
                  showToast({ message: 'Transaksi dikembalikan.', type: 'success' });
                }
              });
            }
          }
        });
        break;
      }

      case 'period-prev':
        if (state.period !== 'all') store.setPeriod(shiftMonthKey(state.period, -1));
        break;

      case 'period-next':
        if (state.period !== 'all') store.setPeriod(shiftMonthKey(state.period, 1));
        break;

      case 'period-toggle-all':
        store.setPeriod(state.period === 'all' ? getCurrentMonthKey() : 'all');
        break;

      case 'open-target-modal':
        openTargetModal({
          onSubmit: (payload) => {
            store.addSavingsTarget(payload);
            showToast({ message: `Target "${payload.name}" berhasil dibuat!`, type: 'success' });
          }
        });
        break;

      case 'open-deposit-modal': {
        const targetId = actionEl.getAttribute('data-target-id');
        const target = state.savingsTargets.find((t) => t.id === targetId);
        if (!target) break;
        const { summary } = getDerivedData(state);
        const pace = calculateMonthlySavingsPace(state.transactions, state.ratios);
        const prevProg = calculateTargetProgress(target, state.savingsDeposits, pace);

        openDepositModal({
          target,
          availableSavings: summary.pots.savings.balance,
          remainingToGoal: prevProg.remainingAmount,
          onSubmit: (depPayload) => {
            store.depositToTarget(depPayload);
            const nextState = store.getState();
            const nextProg = calculateTargetProgress(target, nextState.savingsDeposits, pace);
            if (nextProg.isAchieved) {
              launchConfetti();
              showToast({ message: `Selamat! Target "${target.name}" tercapai 100%!`, type: 'success' });
            } else {
              showToast({ message: `Setoran ke "${target.name}" berhasil dicatat.`, type: 'success' });
            }
          }
        });
        break;
      }

      case 'delete-target': {
        const targetId = actionEl.getAttribute('data-target-id');
        const target = state.savingsTargets.find((t) => t.id === targetId);
        if (!target) break;
        openConfirmModal({
          title: 'Hapus Target Tabungan?',
          message: `Target "${target.name}" beserta catatan setorannya akan dihapus dan saldo dikembalikan ke pos Savings.`,
          confirmLabel: 'Hapus Target',
          onConfirm: () => {
            store.deleteSavingsTarget(targetId);
            showToast({ message: 'Target tabungan dihapus.', type: 'warning' });
          }
        });
        break;
      }

      case 'load-demo':
        store.loadDemoData();
        showToast({ message: 'Data demo 3 bulan berhasil dimuat!', type: 'success' });
        break;

      case 'export-csv': {
        const rows = [
          ['Tanggal', 'Jenis', 'Pos', 'Kategori/Sumber', 'Nominal (IDR)', 'Alokasi Needs', 'Alokasi Wants', 'Alokasi Savings', 'Catatan']
        ];
        state.transactions.forEach((t) => {
          rows.push([
            t.date,
            t.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
            t.type === 'income' ? 'Auto Split' : t.pot,
            t.type === 'income' ? t.source : t.category,
            t.amount,
            t.allocation ? t.allocation.needs : '',
            t.allocation ? t.allocation.wants : '',
            t.allocation ? t.allocation.savings : '',
            t.note || ''
          ]);
        });
        downloadFile(buildCsvContent(rows), `dompetku-transaksi-${getTodayISO()}.csv`, 'text/csv;charset=utf-8;');
        showToast({ message: 'File CSV transaksi berhasil diunduh.', type: 'success' });
        break;
      }

      case 'export-json': {
        const backup = JSON.stringify(state, null, 2);
        downloadFile(backup, `dompetku-backup-${getTodayISO()}.json`, 'application/json');
        showToast({ message: 'Backup JSON berhasil diunduh.', type: 'success' });
        break;
      }

      case 'reset-all-data':
        openDoubleResetModal(() => {
          store.resetAllData();
          showToast({ message: 'Seluruh data DompetKu telah direset.', type: 'warning' });
        });
        break;

      default:
        break;
    }
  });

  document.addEventListener('dompetku:save-ratios', (e) => {
    const res = store.setRatios(e.detail);
    if (res.ok) {
      showToast({ message: `Rasio baru (${e.detail.needs}/${e.detail.wants}/${e.detail.savings}) disimpan.`, type: 'success' });
    } else {
      showToast({ message: res.error || 'Gagal menyimpan rasio.', type: 'error' });
    }
  });

  document.addEventListener('change', (e) => {
    if (e.target.id !== 'import-json-input') return;
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = store.importBackup(String(reader.result || ''));
      if (res.ok) {
        showToast({ message: 'Data backup JSON berhasil diimpor!', type: 'success' });
      } else {
        showToast({ message: res.error || 'Gagal mengimpor file JSON.', type: 'error' });
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  });
}

function setupKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal();
      return;
    }

    const appShell = document.getElementById('app-shell');
    if (!appShell || appShell.hidden) return;

    const activeTag = (document.activeElement?.tagName || '').toLowerCase();
    const isTyping = activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select';
    if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;

    const modalOpen = document.getElementById('modal-root')?.classList.contains('is-open');
    if (modalOpen) return;

    if (e.key === 'n' || e.key === 'N') {
      e.preventDefault();
      handleOpenTransactionModal(null);
    } else if (e.key === '/') {
      e.preventDefault();
      if (currentRoute !== 'transaksi') navigate('transaksi');
      setTimeout(() => document.getElementById('tx-search-input')?.focus(), 40);
    }
  });
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
        // Abaikan jika browser membatasi service worker pada environment lokal tertentu
      });
    });
  }
}

async function init() {
  applyTheme(store.getState().theme);
  setupEventDelegation();
  setupKeyboardShortcuts();
  registerServiceWorker();

  store.subscribe(() => {
    if (authResolved) renderApp();
  });

  await subscribeAuthState(async ({ configured, user }) => {
    firebaseReady = configured;
    authResolved = true;

    if (user) {
      await store.useSession(user);
      updateRouteGuardUI();
      maybePromptGuestMigration(user);
    } else if (store.isGuest) {
      await store.useSession(null);
      updateRouteGuardUI();
    } else {
      await store.useSession(null);
      updateRouteGuardUI();
    }
  });
}

init();
