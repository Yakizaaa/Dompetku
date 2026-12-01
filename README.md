# DompetKu — Manajemen Keuangan 50/30/20 (Cloud Sync & PWA)

**DompetKu** adalah aplikasi web manajemen keuangan pribadi bergaya fintech modern yang secara otomatis membagi setiap pemasukan ke dalam 3 pos keuangan (**Needs**, **Wants**, dan **Savings**) berdasarkan metode budgeting **50/30/20** (atau rasio kustom).

Dibangun sepenuhnya dengan **HTML5, CSS3, Vanilla JavaScript (ES6+ Modules)**, dan **Firebase v10+ Modular SDK (CDN ESM)** tanpa bundler maupun framework. Siap di-deploy langsung ke **GitHub Pages** dan dapat di-install sebagai **PWA**.

---

## Fitur Utama

- **Alokasi Otomatis 50/30/20**: Pemasukan otomatis dibagi menjadi Needs (50%), Wants (30%), dan Savings (20%) dalam integer Rupiah dengan animasi *count-up* & *cascade*.
- **Autentikasi Firebase**: Login & Daftar dengan **Google Sign-In** dan **Email + Password** (termasuk lupa password), *route guard*, serta **Mode Tamu** (*localStorage*).
- **Sinkronisasi Cloud & Offline-First**: Data tersimpan terisolasi per pengguna di **Cloud Firestore** (`users/{uid}/...`) dengan `persistentLocalCache` multi-tab, `onSnapshot` real-time lintas perangkat, indikator status (`Tersinkron ✓` / `Menyimpan…` / `Offline`), dan **migrasi otomatis** data Mode Tamu ke cloud lewat `writeBatch`.
- **Tabungan & Target**: Lacak target tabungan, setor dana dari pos Savings, estimasi pencapaian (*"Dengan pace sekarang, target tercapai dalam X bulan"*), dan efek konfeti saat target tercapai.
- **Dashboard & Grafik SVG Kustom**: Donut Chart, Bar Chart, Line Chart 6 bulan, serta **Financial Health Score (0–100)**.
- **PWA & Siap GitHub Pages**: Seluruh path relatif (`./`), dukungan offline via `sw.js`, `manifest.webmanifest`, `404.html`, `.nojekyll`, dan GitHub Actions workflow.

---

## Animasi & Smooth Scrolling

DompetKu menggunakan **GSAP + ScrollTrigger + Lenis** untuk meningkatkan pengalaman antarmuka tanpa mengubah framework atau struktur aplikasi:

- **GSAP + ScrollTrigger**: animasi judul per kata saat masuk area layar, serta animasi masuk untuk kartu ketika halaman di-scroll.
- **Lenis**: membuat scrolling dengan mouse/trackpad terasa lebih halus dan terintegrasi dengan ScrollTrigger.
- **Hover feedback**: kartu memiliki respons hover ringan.
- **Fallback**: jika CDN animasi tidak dapat dimuat, aplikasi tetap berjalan dengan transisi CSS biasa. Pengaturan `prefers-reduced-motion` tetap dihormati.

Library GSAP dan Lenis dimuat melalui CDN saat aplikasi dibuka, sehingga koneksi internet diperlukan untuk efek animasi tambahan tersebut. Fitur utama aplikasi tetap menggunakan HTML, CSS, dan Vanilla JavaScript.

---

## Panduan Setup Firebase (Langkah demi Langkah)

### 1. Buat Project, Authentication, dan Firestore di Firebase Console
1. Buka [Firebase Console](https://console.firebase.google.com/) dan klik **Add project** (atau **Create a project**), beri nama misalnya `dompetku-app`, lalu selesaikan pembuatan project.
2. Di menu kiri, buka **Build → Authentication → Get started**:
   - Buka tab **Sign-in method**.
   - Aktifkan **Email/Password** (klik *Enable* → *Save*).
   - Aktifkan **Google** (klik *Enable*, pilih *Project support email*, lalu *Save*).
3. Di menu kiri, buka **Build → Firestore Database → Create database**:
   - Pilih lokasi server terdekat (misalnya `asia-southeast2` Jakarta atau `asia-southeast1` Singapore).
   - Pilih mode **Start in production mode** (kita akan memasang aturan keamanan di langkah 3).

### 2. Salin Config Web App ke `js/firebase-config.js`
1. Di Firebase Console, klik ikon **Roda Gigi (Project settings)** di kiri atas → tab **General**.
2. Scroll ke bagian **Your apps** → klik ikon web **`</>`**, beri nama `DompetKu Web`, lalu klik **Register app**.
3. Salin objek `firebaseConfig` yang muncul, lalu tempel ke file [`js/firebase-config.js`](js/firebase-config.js):
   ```js
   export const firebaseConfig = {
     apiKey: 'AIzaSy...',
     authDomain: 'project-kamu.firebaseapp.com',
     projectId: 'project-kamu',
     storageBucket: 'project-kamu.appspot.com',
     messagingSenderId: '1234567890',
     appId: '1:1234567890:web:abcdef'
   };
   ```

### 3. Pasang `firestore.rules` dan Publish
1. Di Firebase Console, buka **Build → Firestore Database → tab Rules**.
2. Buka file [`firestore.rules`](firestore.rules) di repository ini, salin seluruh isinya, lalu tempel ke editor Rules di Firebase Console.
3. Klik tombol **Publish**. Aturan ini memastikan setiap pengguna hanya bisa membaca dan menulis datanya sendiri di bawah `users/{uid}` dengan validasi tipe data.

### 4. Daftarkan Domain GitHub Pages di Authorized Domains (Wajib!)
Agar **Google Sign-In** bekerja setelah dideploy ke GitHub Pages:
1. Di Firebase Console, buka **Build → Authentication → tab Settings → Authorized domains**.
2. Klik **Add domain**.
3. Masukkan domain GitHub Pages Anda **tanpa** `https://` dan **tanpa** nama repo/path, misalnya:
   ```text
   username.github.io
   ```
4. Pastikan `localhost` dan `127.0.0.1` juga tetap ada di daftar untuk pengujian lokal.

---

## Cara Push & Deploy ke GitHub Pages

1. Inisialisasi git (jika belum) dan push ke repository GitHub Anda:
   ```bash
   git init
   git add .
   git commit -m "Deploy DompetKu PWA + Firebase Sync"
   git branch -M main
   git remote add origin https://github.com/username/dompetku.git
   git push -u origin main
   ```
2. Aktifkan GitHub Pages di repository GitHub:
   - Buka tab **Settings → Pages**.
   - **Opsi A (GitHub Actions — direkomendasikan):** Pada bagian *Build and deployment → Source*, pilih **GitHub Actions**. Workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml) akan otomatis berjalan setiap kali Anda push ke branch `main`.
   - **Opsi B (Deploy from branch):** Pilih **Deploy from a branch**, pilih branch `main` dan folder `/ (root)`, lalu klik **Save**.
3. Aplikasi dapat diakses di `https://username.github.io/dompetku/`.

---

## Cara Menjalankan di Komputer Lokal

Karena aplikasi memakai **ES6 Modules** (`<script type="module">`) dan **Service Worker**, jalankan melalui server HTTP lokal (**jangan** membuka `index.html` langsung via `file://`):

```bash
# Menggunakan Node.js
npx serve .

# Atau menggunakan Python 3
python -m http.server 8080
```

Atau gunakan ekstensi **Live Server** di VS Code, lalu buka `http://localhost:8080` (atau port yang muncul).

---

## Troubleshooting

1. **Error `auth/unauthorized-domain` saat klik Login Google**
   - Penyebab: Domain tempat aplikasi berjalan belum ditambahkan ke Firebase Authentication.
   - Solusi: Buka **Firebase Console → Authentication → Settings → Authorized domains**, lalu tambahkan `username.github.io` (tanpa `https://` dan tanpa `/nama-repo`) atau `localhost`.

2. **Halaman 404 di GitHub Pages atau aset CSS/JS tidak termuat**
   - Penyebab: File `.nojekyll` hilang atau ada path absolut berawalan `/` di subfolder `/nama-repo/`.
   - Solusi: Pastikan file `.nojekyll` ada di root repository dan seluruh pemanggilan aset menggunakan path relatif `./` seperti `./css/...` dan `./js/...`. File [`404.html`](404.html) juga sudah disiapkan untuk mengarahkan kembali ke `./index.html`.

3. **ES Module diblokir (CORS error) saat membuka `index.html`**
   - Penyebab: Membuka file langsung dengan protokol `file://`.
   - Solusi: Jalankan lewat server lokal (`npx serve .`, `python -m http.server 8080`, atau Live Server).

4. **Error Firestore `permission-denied` / `Missing or insufficient permissions`**
   - Penyebab: Rules di Firestore Console belum diperbarui atau masih dalam mode *locked* (`allow read, write: if false;`), atau payload tidak lolos validasi schema.
   - Solusi: Salin isi [`firestore.rules`](firestore.rules) ke **Firestore Database → Rules** lalu klik **Publish**, dan pastikan pengguna sudah login sebelum membaca/menulis cloud data.

---

## Rumus 50/30/20 & Struktur Data

- Semua nominal disimpan sebagai **integer Rupiah**:
  - `wants = Math.floor((income * R_wants) / 100)`
  - `savings = Math.floor((income * R_savings) / 100)`
  - `needs = income - wants - savings` (menjamin `needs + wants + savings === income`)
- Struktur koleksi Firestore per pengguna:
  ```text
  users/{uid}
    ├─ (profile: displayName, email, createdAt, theme, split: {needs, wants, savings}, period)
    ├─ transactions/{id}   (type, amount, pos, category, source, date, note, ratios, allocation, createdAt, updatedAt)
    ├─ goals/{id}          (name, target, saved, deadline, createdAt, updatedAt)
    └─ deposits/{id}       (targetId, amount, date, note, createdAt)
  ```
