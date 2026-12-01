/**
 * DompetKu — State Management dengan Pola Adapter (LocalAdapter & FirestoreAdapter)
 *
 * Arsitektur:
 * - LocalAdapter: Menyimpan data tamu di localStorage (tanpa token/password).
 * - FirestoreAdapter: Sinkronisasi real-time per pengguna di `users/{uid}` dengan
 *   offline persistence (persistentLocalCache), writeBatch migrasi, dan UI optimistis.
 * - Derived State: Saldo pos selalu dihitung oleh calculator.js dari daftar transaksi.
 */

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { calculateSplit, validateRatios } from './calculator.js';
import { getFirebaseServices } from './firebase-config.js';
import { generateId, getCurrentMonthKey, shiftMonthKey } from './utils.js';

const STORAGE_KEY = 'dompetku_fintech_v1';
const GUEST_MODE_KEY = 'dompetku_guest_mode_v1';
const VALID_POTS = new Set(['needs', 'wants', 'savings']);

function detectPreferredTheme() {
  try {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
  } catch {
    // Abaikan pada environment terbatas
  }
  return 'dark';
}

export function createEmptyState() {
  return {
    version: 1,
    theme: detectPreferredTheme(),
    ratios: { needs: 50, wants: 30, savings: 20, preset: '50/30/20' },
    period: getCurrentMonthKey(),
    transactions: [],
    savingsTargets: [],
    savingsDeposits: []
  };
}

/**
 * Validasi & sanitasi payload transaksi di sisi klien sebelum disimpan.
 */
function sanitizeTransactionInput(payload, ratios) {
  const amount = Math.round(Number(payload?.amount) || 0);
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error('Nominal harus berupa bilangan bulat lebih dari 0.');
  }

  const isIncome = payload.type === 'income';
  const pos = isIncome ? null : (VALID_POTS.has(payload.pot) ? payload.pot : 'needs');
  const date = typeof payload.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(payload.date)
    ? payload.date
    : new Date().toISOString().slice(0, 10);

  const note = String(payload.note || '').trim().slice(0, 160);
  const source = isIncome ? String(payload.source || 'Gaji').trim().slice(0, 40) : null;
  const category = isIncome
    ? source
    : String(payload.category || 'Kebutuhan Lain').trim().slice(0, 50);

  const txRatios = isIncome
    ? { needs: ratios.needs, wants: ratios.wants, savings: ratios.savings }
    : null;

  return {
    type: isIncome ? 'income' : 'expense',
    amount,
    source,
    pot: pos,
    pos,
    category,
    date,
    note,
    ratios: txRatios,
    allocation: isIncome ? calculateSplit(amount, txRatios) : null
  };
}

/**
 * Bangun 3 bulan data demo realistis Indonesia.
 */
export function buildDemoDataset(ratios) {
  const m0 = getCurrentMonthKey();
  const m1 = shiftMonthKey(m0, -1);
  const m2 = shiftMonthKey(m0, -2);

  const makeIncome = (date, amount, source, note) => ({
    id: generateId(),
    type: 'income',
    amount,
    source,
    category: source,
    pot: null,
    pos: null,
    date,
    note,
    ratios: { needs: ratios.needs, wants: ratios.wants, savings: ratios.savings },
    allocation: calculateSplit(amount, ratios),
    createdAt: `${date}T09:00:00`,
    updatedAt: `${date}T09:00:00`
  });

  const makeExpense = (date, amount, pot, category, note) => ({
    id: generateId(),
    type: 'expense',
    amount,
    pot,
    pos: pot,
    category,
    source: null,
    date,
    note,
    createdAt: `${date}T12:30:00`,
    updatedAt: `${date}T12:30:00`
  });

  const transactions = [
    makeIncome(`${m2}-01`, 8500000, 'Gaji', 'Gaji bulanan kantor'),
    makeIncome(`${m2}-16`, 1500000, 'Freelance', 'Desain landing page UMKM'),
    makeExpense(`${m2}-02`, 1750000, 'needs', 'Sewa / Kos', 'Bayar kos bulanan'),
    makeExpense(`${m2}-04`, 420000, 'needs', 'Listrik & Air', 'Token PLN & air bersih'),
    makeExpense(`${m2}-07`, 1250000, 'needs', 'Makan & Minum', 'Belanja bahan & makan harian'),
    makeExpense(`${m2}-10`, 480000, 'needs', 'Transportasi', 'KRL & ojek online'),
    makeExpense(`${m2}-12`, 250000, 'needs', 'Pulsa & Internet', 'Paket data & Wi-Fi'),
    makeExpense(`${m2}-15`, 185000, 'wants', 'Streaming', 'Netflix, Spotify & YouTube Premium'),
    makeExpense(`${m2}-19`, 640000, 'wants', 'Nongkrong', 'Ngopi & makan bareng teman'),
    makeExpense(`${m2}-24`, 950000, 'wants', 'Belanja', 'Sepatu lari diskon'),

    makeIncome(`${m1}-01`, 8500000, 'Gaji', 'Gaji bulanan kantor'),
    makeIncome(`${m1}-20`, 2200000, 'Bonus', 'Bonus pencapaian Q3'),
    makeExpense(`${m1}-02`, 1750000, 'needs', 'Sewa / Kos', 'Bayar kos bulanan'),
    makeExpense(`${m1}-05`, 390000, 'needs', 'Listrik & Air', 'Token listrik & PDAM'),
    makeExpense(`${m1}-08`, 1480000, 'needs', 'Makan & Minum', 'Makan siang kantor & groceries'),
    makeExpense(`${m1}-11`, 520000, 'needs', 'Transportasi', 'BBM & tol mingguan'),
    makeExpense(`${m1}-14`, 320000, 'needs', 'Kesehatan', 'Vitamin & cek gigi rutin'),
    makeExpense(`${m1}-17`, 185000, 'wants', 'Streaming', 'Langganan digital bulanan'),
    makeExpense(`${m1}-21`, 890000, 'wants', 'Nongkrong', 'Makan malam akhir pekan'),
    makeExpense(`${m1}-25`, 1450000, 'wants', 'Belanja', 'Jaket & aksesoris kerja'),
    makeExpense(`${m1}-28`, 420000, 'wants', 'Hiburan', 'Tiket konser indie & bioskop'),

    makeIncome(`${m0}-01`, 9000000, 'Gaji', 'Gaji bulanan + kenaikan tunjangan'),
    makeIncome(`${m0}-14`, 1800000, 'Freelance', 'Audit UI aplikasi mobile'),
    makeExpense(`${m0}-02`, 1750000, 'needs', 'Sewa / Kos', 'Bayar kos bulanan'),
    makeExpense(`${m0}-04`, 410000, 'needs', 'Listrik & Air', 'Token listrik & iuran air'),
    makeExpense(`${m0}-06`, 250000, 'needs', 'Pulsa & Internet', 'Wi-Fi rumah & paket data'),
    makeExpense(`${m0}-10`, 1320000, 'needs', 'Makan & Minum', 'Belanja mingguan & makan siang'),
    makeExpense(`${m0}-15`, 460000, 'needs', 'Transportasi', 'Transportasi harian KRL/MRT'),
    makeExpense(`${m0}-18`, 185000, 'wants', 'Streaming', 'Netflix & Spotify Duo'),
    makeExpense(`${m0}-21`, 540000, 'wants', 'Nongkrong', 'Kopi & brunch weekend'),
    makeExpense(`${m0}-25`, 780000, 'wants', 'Belanja', 'Skincare & buku desain'),
    makeExpense(`${m0}-28`, 290000, 'wants', 'Jajan', 'Boba, martabak & cemilan')
  ];

  const t1Id = generateId();
  const t2Id = generateId();
  const t3Id = generateId();

  const savingsTargets = [
    {
      id: t1Id,
      name: 'Dana Darurat 6 Bulan',
      targetAmount: 15000000,
      deadline: `${shiftMonthKey(m0, 9)}-15`,
      createdAt: `${m2}-01T10:00:00`
    },
    {
      id: t2Id,
      name: 'Upgrade Laptop Kerja',
      targetAmount: 12000000,
      deadline: `${shiftMonthKey(m0, 5)}-28`,
      createdAt: `${m1}-05T10:00:00`
    },
    {
      id: t3Id,
      name: 'Liburan Akhir Tahun Bali',
      targetAmount: 4500000,
      deadline: `${shiftMonthKey(m0, 3)}-20`,
      createdAt: `${m0}-02T10:00:00`
    }
  ];

  const savingsDeposits = [
    { id: generateId(), targetId: t1Id, amount: 1500000, date: `${m2}-25`, note: 'Setoran rutin Sep' },
    { id: generateId(), targetId: t1Id, amount: 1800000, date: `${m1}-26`, note: 'Setoran rutin Okt' },
    { id: generateId(), targetId: t2Id, amount: 1200000, date: `${m0}-15`, note: 'Sisihan freelance' },
    { id: generateId(), targetId: t3Id, amount: 750000, date: `${m0}-20`, note: 'Tabungan tiket pesawat' }
  ];

  return { transactions, savingsTargets, savingsDeposits };
}

/* ==========================================================================
   LocalAdapter (Guest Mode / Offline LocalStorage)
   ========================================================================== */

export class LocalAdapter {
  constructor() {
    this.mode = 'local';
    this.storageAvailable = true;
  }

  readState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { state: createEmptyState(), storageAvailable: true };
      const parsed = JSON.parse(raw);
      const base = createEmptyState();
      const ratios = validateRatios(parsed?.ratios).valid
        ? {
            needs: Math.round(parsed.ratios.needs),
            wants: Math.round(parsed.ratios.wants),
            savings: Math.round(parsed.ratios.savings),
            preset: parsed.ratios.preset || 'custom'
          }
        : base.ratios;

      return {
        storageAvailable: true,
        state: {
          version: 1,
          theme: parsed?.theme === 'light' || parsed?.theme === 'dark' ? parsed.theme : base.theme,
          ratios,
          period: typeof parsed?.period === 'string' && parsed.period ? parsed.period : base.period,
          transactions: Array.isArray(parsed?.transactions) ? parsed.transactions : [],
          savingsTargets: Array.isArray(parsed?.savingsTargets) ? parsed.savingsTargets : [],
          savingsDeposits: Array.isArray(parsed?.savingsDeposits) ? parsed.savingsDeposits : []
        }
      };
    } catch {
      this.storageAvailable = false;
      return { state: createEmptyState(), storageAvailable: false };
    }
  }

  writeState(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      this.storageAvailable = true;
      return { ok: true };
    } catch {
      this.storageAvailable = false;
      return {
        ok: false,
        error: 'Penyimpanan lokal penuh atau diblokir browser. Perubahan aktif selama tab terbuka.'
      };
    }
  }

  hasLocalData() {
    const { state } = this.readState();
    return (
      state.transactions.length > 0 ||
      state.savingsTargets.length > 0 ||
      state.savingsDeposits.length > 0
    );
  }

  clearDataPreservingTheme(theme) {
    const fresh = createEmptyState();
    fresh.theme = theme;
    return this.writeState(fresh);
  }

  connect(onData) {
    const { state, storageAvailable } = this.readState();
    this.storageAvailable = storageAvailable;
    onData(state, 'local');
    return () => {};
  }

  async saveProfilePatch(nextState) {
    return this.writeState(nextState);
  }

  async upsertTransaction(tx, nextState) {
    return this.writeState(nextState);
  }

  async removeTransaction(id, nextState) {
    return this.writeState(nextState);
  }

  async addGoal(goal, nextState) {
    return this.writeState(nextState);
  }

  async removeGoalAndDeposits(goalId, depIds, nextState) {
    void depIds;
    return this.writeState(nextState);
  }

  async addDeposit(deposit, newSavedTotal, nextState) {
    void newSavedTotal;
    return this.writeState(nextState);
  }

  async replaceAll(nextState) {
    return this.writeState(nextState);
  }
}

/* ==========================================================================
   FirestoreAdapter (Authenticated Cloud Sync + Offline Persistence)
   ========================================================================== */

export class FirestoreAdapter {
  constructor(user) {
    this.mode = 'firestore';
    this.user = user;
    this.uid = user.uid;
    this._unsubs = [];
    this._db = null;
    this._profile = null;
    this._transactions = [];
    this._goals = [];
    this._deposits = [];
    this._pendingWrites = false;
    this._fromCache = false;
  }

  _emit(onData) {
    const base = createEmptyState();
    const profile = this._profile || {};
    const split = profile.split;
    const ratios = validateRatios(split).valid
      ? {
          needs: Math.round(split.needs),
          wants: Math.round(split.wants),
          savings: Math.round(split.savings),
          preset: split.preset || 'custom'
        }
      : base.ratios;

    const state = {
      version: 1,
      theme: profile.theme === 'light' || profile.theme === 'dark' ? profile.theme : base.theme,
      ratios,
      period: typeof profile.period === 'string' && profile.period ? profile.period : base.period,
      transactions: [...this._transactions],
      savingsTargets: [...this._goals],
      savingsDeposits: [...this._deposits]
    };

    let syncStatus = 'synced';
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      syncStatus = 'offline';
    } else if (this._pendingWrites) {
      syncStatus = 'syncing';
    }

    onData(state, syncStatus);
  }

  async connect(onData, onError) {
    const { configured, db } = await getFirebaseServices();
    if (!configured || !db) {
      onError?.('Firestore belum terkonfigurasi.');
      return () => {};
    }
    this._db = db;

    const userRef = doc(db, 'users', this.uid);
    const txCol = collection(db, 'users', this.uid, 'transactions');
    const goalsCol = collection(db, 'users', this.uid, 'goals');
    const depositsCol = collection(db, 'users', this.uid, 'deposits');

    // Pastikan dokumen profil users/{uid} tersedia saat login pertama
    try {
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        const defaultState = createEmptyState();
        await setDoc(userRef, {
          displayName: this.user.displayName || this.user.email?.split('@')[0] || 'Pengguna DompetKu',
          email: this.user.email || '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          theme: defaultState.theme,
          period: defaultState.period,
          split: defaultState.ratios
        });
      }
    } catch {
      // Tetap lanjutkan dengan cache offline jika sedang offline
    }

    const u1 = onSnapshot(userRef, { includeMetadataChanges: true }, (snap) => {
      this._pendingWrites = snap.metadata.hasPendingWrites;
      this._fromCache = snap.metadata.fromCache;
      if (snap.exists()) {
        this._profile = snap.data();
      }
      this._emit(onData);
    }, (err) => onError?.(err?.message));

    const u2 = onSnapshot(txCol, { includeMetadataChanges: true }, (snap) => {
      this._pendingWrites = snap.metadata.hasPendingWrites;
      this._transactions = snap.docs.map((d) => {
        const data = d.data();
        const pot = data.pos || data.pot || null;
        return {
          id: d.id,
          type: data.type === 'income' ? 'income' : 'expense',
          amount: Math.round(Number(data.amount) || 0),
          source: data.source || null,
          pot,
          pos: pot,
          category: data.category || '',
          date: data.date || '',
          note: data.note || '',
          ratios: data.ratios || null,
          allocation: data.allocation || null,
          createdAt: typeof data.createdAt === 'string'
            ? data.createdAt
            : data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          updatedAt: typeof data.updatedAt === 'string'
            ? data.updatedAt
            : data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString()
        };
      });
      this._emit(onData);
    }, (err) => onError?.(err?.message));

    const u3 = onSnapshot(goalsCol, { includeMetadataChanges: true }, (snap) => {
      this._pendingWrites = snap.metadata.hasPendingWrites;
      this._goals = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: data.name || '',
          targetAmount: Math.round(Number(data.target ?? data.targetAmount) || 0),
          saved: Math.round(Number(data.saved) || 0),
          deadline: data.deadline || '',
          createdAt: typeof data.createdAt === 'string'
            ? data.createdAt
            : data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString()
        };
      });
      this._emit(onData);
    }, (err) => onError?.(err?.message));

    const u4 = onSnapshot(depositsCol, { includeMetadataChanges: true }, (snap) => {
      this._pendingWrites = snap.metadata.hasPendingWrites;
      this._deposits = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          targetId: data.targetId || '',
          amount: Math.round(Number(data.amount) || 0),
          date: data.date || '',
          note: data.note || ''
        };
      });
      this._emit(onData);
    }, (err) => onError?.(err?.message));

    this._unsubs = [u1, u2, u3, u4];
    return () => this.disconnect();
  }

  disconnect() {
    this._unsubs.forEach((u) => {
      try { u(); } catch { /* noop */ }
    });
    this._unsubs = [];
  }

  async saveProfilePatch(nextState, extra = {}) {
    if (!this._db) return { ok: false };
    const userRef = doc(this._db, 'users', this.uid);
    const payload = {
      theme: nextState.theme,
      period: nextState.period,
      split: nextState.ratios,
      updatedAt: serverTimestamp(),
      ...extra
    };
    await setDoc(userRef, payload, { merge: true });
    return { ok: true };
  }

  async upsertTransaction(tx) {
    if (!this._db) return { ok: false };
    const txRef = doc(this._db, 'users', this.uid, 'transactions', tx.id);
    await setDoc(txRef, {
      type: tx.type,
      amount: tx.amount,
      pos: tx.pot || null,
      category: tx.category,
      source: tx.source || null,
      date: tx.date,
      note: tx.note || '',
      ratios: tx.ratios || null,
      allocation: tx.allocation || null,
      createdAt: tx.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    return { ok: true };
  }

  async removeTransaction(id) {
    if (!this._db) return { ok: false };
    await deleteDoc(doc(this._db, 'users', this.uid, 'transactions', id));
    return { ok: true };
  }

  async addGoal(goal) {
    if (!this._db) return { ok: false };
    const ref = doc(this._db, 'users', this.uid, 'goals', goal.id);
    await setDoc(ref, {
      name: goal.name,
      target: goal.targetAmount,
      saved: 0,
      deadline: goal.deadline || '',
      createdAt: goal.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    return { ok: true };
  }

  async removeGoalAndDeposits(goalId, depIds) {
    if (!this._db) return { ok: false };
    const ops = [
      (b) => b.delete(doc(this._db, 'users', this.uid, 'goals', goalId)),
      ...depIds.map((dId) => (b) => b.delete(doc(this._db, 'users', this.uid, 'deposits', dId)))
    ];
    await this._commitInBatches(ops);
    return { ok: true };
  }

  async addDeposit(deposit, newSavedTotal) {
    if (!this._db) return { ok: false };
    const batch = writeBatch(this._db);
    batch.set(doc(this._db, 'users', this.uid, 'deposits', deposit.id), {
      targetId: deposit.targetId,
      amount: deposit.amount,
      date: deposit.date,
      note: deposit.note || '',
      createdAt: new Date().toISOString()
    });
    batch.update(doc(this._db, 'users', this.uid, 'goals', deposit.targetId), {
      saved: newSavedTotal,
      updatedAt: new Date().toISOString()
    });
    await batch.commit();
    return { ok: true };
  }

  /**
   * Hapus seluruh koleksi lama lalu unggah dataset baru menggunakan chunked writeBatch (maks 450 op/batch).
   */
  async replaceAll(nextState) {
    if (!this._db) return { ok: false };
    const ops = [];

    for (const tx of this._transactions) {
      ops.push((b) => b.delete(doc(this._db, 'users', this.uid, 'transactions', tx.id)));
    }
    for (const g of this._goals) {
      ops.push((b) => b.delete(doc(this._db, 'users', this.uid, 'goals', g.id)));
    }
    for (const d of this._deposits) {
      ops.push((b) => b.delete(doc(this._db, 'users', this.uid, 'deposits', d.id)));
    }

    ops.push((b) =>
      b.set(
        doc(this._db, 'users', this.uid),
        {
          theme: nextState.theme,
          period: nextState.period,
          split: nextState.ratios,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      )
    );

    this._appendDatasetOps(ops, nextState);
    await this._commitInBatches(ops);
    return { ok: true };
  }

  /**
   * Migrasi batch dari localStorage ke Firestore (maks 500 operasi per writeBatch).
   */
  async migrateFromLocalState(localState) {
    if (!this._db) return { ok: false };
    const ops = [
      (b) =>
        b.set(
          doc(this._db, 'users', this.uid),
          {
            theme: localState.theme,
            split: localState.ratios,
            updatedAt: serverTimestamp()
          },
          { merge: true }
        )
    ];
    this._appendDatasetOps(ops, localState);
    await this._commitInBatches(ops);
    return { ok: true };
  }

  _appendDatasetOps(ops, dataset) {
    const savedByGoal = new Map();
    for (const dep of dataset.savingsDeposits || []) {
      savedByGoal.set(dep.targetId, (savedByGoal.get(dep.targetId) || 0) + Math.round(Number(dep.amount) || 0));
    }

    for (const tx of dataset.transactions || []) {
      const pot = tx.pot || tx.pos || null;
      ops.push((b) =>
        b.set(doc(this._db, 'users', this.uid, 'transactions', tx.id), {
          type: tx.type,
          amount: Math.round(Number(tx.amount) || 0),
          pos: pot,
          category: tx.category || '',
          source: tx.source || null,
          date: tx.date,
          note: String(tx.note || '').slice(0, 160),
          ratios: tx.ratios || null,
          allocation: tx.allocation || null,
          createdAt: tx.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString()
        })
      );
    }

    for (const goal of dataset.savingsTargets || []) {
      ops.push((b) =>
        b.set(doc(this._db, 'users', this.uid, 'goals', goal.id), {
          name: goal.name,
          target: Math.round(Number(goal.targetAmount ?? goal.target) || 0),
          saved: savedByGoal.get(goal.id) || 0,
          deadline: goal.deadline || '',
          createdAt: goal.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString()
        })
      );
    }

    for (const dep of dataset.savingsDeposits || []) {
      ops.push((b) =>
        b.set(doc(this._db, 'users', this.uid, 'deposits', dep.id), {
          targetId: dep.targetId,
          amount: Math.round(Number(dep.amount) || 0),
          date: dep.date,
          note: String(dep.note || '').slice(0, 160),
          createdAt: new Date().toISOString()
        })
      );
    }
  }

  async _commitInBatches(opFactories) {
    const CHUNK_SIZE = 450; // Aman di bawah batas maksimal Firestore 500 op/batch
    for (let i = 0; i < opFactories.length; i += CHUNK_SIZE) {
      const slice = opFactories.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(this._db);
      slice.forEach((apply) => apply(batch));
      await batch.commit();
    }
  }
}

/* ==========================================================================
   Unified Store Facade (UI & Business Logic Adapter Consumer)
   ========================================================================== */

class Store {
  constructor() {
    this._localAdapter = new LocalAdapter();
    this._adapter = this._localAdapter;
    const loaded = this._localAdapter.readState();
    this._state = loaded.state;
    this.storageAvailable = loaded.storageAvailable;
    this.syncStatus = 'local'; // 'local' | 'synced' | 'syncing' | 'offline' | 'error'
    this.user = null;
    this.isGuest = this._readGuestPreference();
    this._listeners = new Set();
    this._lastDeleted = null;
    this._disconnectAdapter = null;

    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this._refreshConnectivityStatus());
      window.addEventListener('offline', () => this._refreshConnectivityStatus());
    }
  }

  _readGuestPreference() {
    try {
      return window.localStorage.getItem(GUEST_MODE_KEY) === '1';
    } catch {
      return false;
    }
  }

  setGuestMode(enabled) {
    this.isGuest = Boolean(enabled);
    try {
      if (this.isGuest) window.localStorage.setItem(GUEST_MODE_KEY, '1');
      else window.localStorage.removeItem(GUEST_MODE_KEY);
    } catch {
      // Abaikan jika storage diblokir
    }
    this._notify();
  }

  _refreshConnectivityStatus() {
    if (this._adapter.mode === 'local') {
      this.syncStatus = 'local';
    } else if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.syncStatus = 'offline';
    } else if (this.syncStatus === 'offline') {
      this.syncStatus = 'synced';
    }
    this._notify();
  }

  subscribe(listener) {
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }

  _notify() {
    for (const listener of this._listeners) {
      listener(this._state, { syncStatus: this.syncStatus, user: this.user, isGuest: this.isGuest });
    }
  }

  getState() {
    return this._state;
  }

  getSyncStatus() {
    return this.syncStatus;
  }

  getLocalGuestSummary() {
    const { state } = this._localAdapter.readState();
    return {
      hasData: state.transactions.length > 0 || state.savingsTargets.length > 0,
      txCount: state.transactions.length,
      goalCount: state.savingsTargets.length,
      state
    };
  }

  /**
   * Aktifkan mode Lokal (Tamu) atau mode Cloud (Firestore) berdasarkan status user.
   */
  async useSession(user) {
    if (typeof this._disconnectAdapter === 'function') {
      this._disconnectAdapter();
      this._disconnectAdapter = null;
    }

    this.user = user || null;

    if (!user) {
      this._adapter = this._localAdapter;
      this.syncStatus = 'local';
      this._disconnectAdapter = this._localAdapter.connect((state) => {
        this._state = state;
        this.storageAvailable = this._localAdapter.storageAvailable;
        this._notify();
      });
      return;
    }

    this.setGuestMode(false);
    const fsAdapter = new FirestoreAdapter(user);
    this._adapter = fsAdapter;
    this.syncStatus = navigator.onLine === false ? 'offline' : 'syncing';
    this._notify();

    this._disconnectAdapter = await fsAdapter.connect(
      (state, syncStatus) => {
        this._state = state;
        this.syncStatus = syncStatus;
        this._notify();
      },
      () => {
        this.syncStatus = navigator.onLine === false ? 'offline' : 'error';
        this._notify();
      }
    );
  }

  /**
   * Migrasikan seluruh data tamu localStorage ke akun Firestore aktif.
   */
  async migrateGuestDataToCloud() {
    if (this._adapter.mode !== 'firestore') return { ok: false };
    const { state: localState } = this._localAdapter.readState();
    this.syncStatus = 'syncing';
    this._notify();

    try {
      await this._adapter.migrateFromLocalState(localState);
      this._localAdapter.clearDataPreservingTheme(this._state.theme);
      this.syncStatus = navigator.onLine === false ? 'offline' : 'synced';
      this._notify();
      return { ok: true, txCount: localState.transactions.length, goalCount: localState.savingsTargets.length };
    } catch (err) {
      this.syncStatus = 'error';
      this._notify();
      return { ok: false, error: err?.message || 'Gagal memindahkan data lokal ke cloud.' };
    }
  }

  dismissGuestMigration() {
    this._localAdapter.clearDataPreservingTheme(this._state.theme);
  }

  _optimisticCommit(nextState, persistFn) {
    this._state = nextState;
    if (this._adapter.mode === 'firestore') {
      this.syncStatus = navigator.onLine === false ? 'offline' : 'syncing';
    }
    this._notify();

    Promise.resolve()
      .then(() => persistFn(nextState))
      .then((res) => {
        if (this._adapter.mode === 'local') {
          this.storageAvailable = this._localAdapter.storageAvailable;
        } else {
          this.syncStatus = navigator.onLine === false ? 'offline' : 'synced';
        }
        this._notify();
        return res;
      })
      .catch(() => {
        this.syncStatus = navigator.onLine === false ? 'offline' : 'error';
        this._notify();
      });

    return { ok: true };
  }

  setTheme(theme) {
    const safeTheme = theme === 'light' ? 'light' : 'dark';
    const nextState = { ...this._state, theme: safeTheme };
    return this._optimisticCommit(nextState, (s) => this._adapter.saveProfilePatch(s));
  }

  toggleTheme() {
    return this.setTheme(this._state.theme === 'dark' ? 'light' : 'dark');
  }

  setPeriod(periodKey) {
    const nextState = { ...this._state, period: periodKey };
    return this._optimisticCommit(nextState, (s) => this._adapter.saveProfilePatch(s));
  }

  setRatios(ratios) {
    const check = validateRatios(ratios);
    if (!check.valid) return { ok: false, error: check.error };
    const clean = {
      needs: Math.round(ratios.needs),
      wants: Math.round(ratios.wants),
      savings: Math.round(ratios.savings),
      preset: ratios.preset || 'custom'
    };
    const nextState = { ...this._state, ratios: clean };
    return this._optimisticCommit(nextState, (s) => this._adapter.saveProfilePatch(s));
  }

  updateProfileName(displayName) {
    const clean = String(displayName || '').trim().slice(0, 60);
    if (!clean) return { ok: false, error: 'Nama tidak boleh kosong.' };
    if (this.user) {
      this.user = { ...this.user, displayName: clean };
    }
    if (this._adapter.mode === 'firestore') {
      return this._optimisticCommit(this._state, (s) =>
        this._adapter.saveProfilePatch(s, { displayName: clean })
      );
    }
    return { ok: true };
  }

  addTransaction(payload) {
    let clean;
    try {
      clean = sanitizeTransactionInput(payload, this._state.ratios);
    } catch (err) {
      return { ok: false, error: err.message };
    }

    const now = new Date().toISOString();
    const tx = {
      id: generateId(),
      ...clean,
      createdAt: now,
      updatedAt: now
    };

    const nextState = { ...this._state, transactions: [tx, ...this._state.transactions] };
    const res = this._optimisticCommit(nextState, (s) => this._adapter.upsertTransaction(tx, s));
    return { ...res, transaction: tx };
  }

  updateTransaction(id, payload) {
    const existing = this._state.transactions.find((t) => t.id === id);
    if (!existing) return { ok: false, error: 'Transaksi tidak ditemukan.' };

    const effectiveRatios = existing.ratios || {
      needs: this._state.ratios.needs,
      wants: this._state.ratios.wants,
      savings: this._state.ratios.savings
    };

    let clean;
    try {
      clean = sanitizeTransactionInput(payload, effectiveRatios);
    } catch (err) {
      return { ok: false, error: err.message };
    }

    const updated = {
      ...existing,
      ...clean,
      updatedAt: new Date().toISOString()
    };

    const nextState = {
      ...this._state,
      transactions: this._state.transactions.map((t) => (t.id === id ? updated : t))
    };
    const res = this._optimisticCommit(nextState, (s) => this._adapter.upsertTransaction(updated, s));
    return { ...res, transaction: updated };
  }

  deleteTransaction(id) {
    const idx = this._state.transactions.findIndex((t) => t.id === id);
    if (idx === -1) return { ok: false, error: 'Transaksi tidak ditemukan.' };
    const removed = this._state.transactions[idx];
    this._lastDeleted = { item: removed, index: idx };

    const nextState = {
      ...this._state,
      transactions: this._state.transactions.filter((t) => t.id !== id)
    };
    const res = this._optimisticCommit(nextState, (s) => this._adapter.removeTransaction(id, s));
    return { ...res, removed };
  }

  undoDeleteTransaction() {
    if (!this._lastDeleted) return { ok: false };
    const { item, index } = this._lastDeleted;
    this._lastDeleted = null;
    const transactions = [...this._state.transactions];
    transactions.splice(Math.min(index, transactions.length), 0, item);
    const nextState = { ...this._state, transactions };
    return this._optimisticCommit(nextState, (s) => this._adapter.upsertTransaction(item, s));
  }

  addSavingsTarget({ name, targetAmount, deadline }) {
    const cleanName = String(name || '').trim().slice(0, 60);
    const cleanAmount = Math.round(Number(targetAmount) || 0);
    if (!cleanName || cleanAmount < 1000) {
      return { ok: false, error: 'Nama target & nominal minimal Rp 1.000 wajib diisi.' };
    }

    const target = {
      id: generateId(),
      name: cleanName,
      targetAmount: cleanAmount,
      saved: 0,
      deadline: deadline || '',
      createdAt: new Date().toISOString()
    };
    const nextState = {
      ...this._state,
      savingsTargets: [target, ...this._state.savingsTargets]
    };
    const res = this._optimisticCommit(nextState, (s) => this._adapter.addGoal(target, s));
    return { ...res, target };
  }

  deleteSavingsTarget(targetId) {
    const depIds = this._state.savingsDeposits
      .filter((d) => d.targetId === targetId)
      .map((d) => d.id);
    const nextState = {
      ...this._state,
      savingsTargets: this._state.savingsTargets.filter((t) => t.id !== targetId),
      savingsDeposits: this._state.savingsDeposits.filter((d) => d.targetId !== targetId)
    };
    return this._optimisticCommit(nextState, (s) =>
      this._adapter.removeGoalAndDeposits(targetId, depIds, s)
    );
  }

  depositToTarget({ targetId, amount, date, note }) {
    const cleanAmount = Math.round(Number(amount) || 0);
    if (!Number.isInteger(cleanAmount) || cleanAmount <= 0) {
      return { ok: false, error: 'Nominal setoran harus lebih dari Rp 0.' };
    }

    const deposit = {
      id: generateId(),
      targetId,
      amount: cleanAmount,
      date: date || new Date().toISOString().slice(0, 10),
      note: String(note || 'Setoran target tabungan').trim().slice(0, 160)
    };

    const nextDeposits = [deposit, ...this._state.savingsDeposits];
    const newSavedTotal = nextDeposits
      .filter((d) => d.targetId === targetId)
      .reduce((acc, d) => acc + d.amount, 0);

    const nextTargets = this._state.savingsTargets.map((t) =>
      t.id === targetId ? { ...t, saved: newSavedTotal } : t
    );

    const nextState = {
      ...this._state,
      savingsTargets: nextTargets,
      savingsDeposits: nextDeposits
    };
    const res = this._optimisticCommit(nextState, (s) =>
      this._adapter.addDeposit(deposit, newSavedTotal, s)
    );
    return { ...res, deposit };
  }

  loadDemoData() {
    const demo = buildDemoDataset(this._state.ratios);
    const nextState = {
      ...this._state,
      period: getCurrentMonthKey(),
      transactions: demo.transactions,
      savingsTargets: demo.savingsTargets,
      savingsDeposits: demo.savingsDeposits
    };
    return this._optimisticCommit(nextState, (s) => this._adapter.replaceAll(s));
  }

  importBackup(rawJson) {
    let parsed;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      return { ok: false, error: 'File JSON tidak valid.' };
    }
    if (!parsed || !Array.isArray(parsed.transactions)) {
      return { ok: false, error: 'Format backup DompetKu tidak dikenali.' };
    }

    const base = createEmptyState();
    const ratios = validateRatios(parsed.ratios).valid
      ? {
          needs: Math.round(parsed.ratios.needs),
          wants: Math.round(parsed.ratios.wants),
          savings: Math.round(parsed.ratios.savings),
          preset: parsed.ratios.preset || 'custom'
        }
      : this._state.ratios;

    const cleanTx = parsed.transactions
      .filter((t) => t && (t.type === 'income' || t.type === 'expense') && Number(t.amount) > 0 && t.date)
      .map((t) => {
        const amt = Math.round(Number(t.amount));
        const isInc = t.type === 'income';
        const r = isInc ? (validateRatios(t.ratios).valid ? t.ratios : ratios) : null;
        const pot = isInc ? null : (t.pot === 'wants' || t.pos === 'wants' ? 'wants' : 'needs');
        return {
          id: String(t.id || generateId()),
          type: t.type,
          amount: amt,
          source: isInc ? String(t.source || 'Lainnya').slice(0, 40) : null,
          pot,
          pos: pot,
          category: String(t.category || (isInc ? 'Lainnya' : 'Kebutuhan Lain')).slice(0, 50),
          date: String(t.date).slice(0, 10),
          note: String(t.note || '').slice(0, 160),
          ratios: r,
          allocation: isInc ? calculateSplit(amt, r) : null,
          createdAt: t.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
      });

    const cleanTargets = Array.isArray(parsed.savingsTargets)
      ? parsed.savingsTargets
          .filter((g) => g && g.name && Number(g.targetAmount ?? g.target) > 0)
          .map((g) => ({
            id: String(g.id || generateId()),
            name: String(g.name).slice(0, 60),
            targetAmount: Math.round(Number(g.targetAmount ?? g.target)),
            deadline: String(g.deadline || ''),
            createdAt: g.createdAt || new Date().toISOString()
          }))
      : [];

    const validTargetIds = new Set(cleanTargets.map((g) => g.id));
    const cleanDeposits = Array.isArray(parsed.savingsDeposits)
      ? parsed.savingsDeposits
          .filter((d) => d && validTargetIds.has(d.targetId) && Number(d.amount) > 0 && d.date)
          .map((d) => ({
            id: String(d.id || generateId()),
            targetId: String(d.targetId),
            amount: Math.round(Number(d.amount)),
            date: String(d.date).slice(0, 10),
            note: String(d.note || '').slice(0, 160)
          }))
      : [];

    const nextState = {
      ...base,
      theme: this._state.theme,
      ratios,
      period: typeof parsed.period === 'string' ? parsed.period : getCurrentMonthKey(),
      transactions: cleanTx,
      savingsTargets: cleanTargets,
      savingsDeposits: cleanDeposits
    };
    return this._optimisticCommit(nextState, (s) => this._adapter.replaceAll(s));
  }

  resetAllData() {
    this._lastDeleted = null;
    const fresh = createEmptyState();
    fresh.theme = this._state.theme;
    return this._optimisticCommit(fresh, (s) => this._adapter.replaceAll(s));
  }
}

export const store = new Store();
