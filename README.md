# 🌍 GeoSense AI
### Dashboard Monitoring Bencana Realtime — BMKG Indonesia

> Sistem monitoring bencana berbasis web yang mengintegrasikan data gempa, tsunami, dan cuaca secara **realtime** dari BMKG, dilengkapi **AI/ML pipeline** untuk klasifikasi risiko, deteksi anomali, dan analisis klaster seismik.

---

## 📋 Daftar Isi

- [Tentang Proyek](#-tentang-proyek)
- [Arsitektur Sistem](#-arsitektur-sistem)
- [Fitur Utama](#-fitur-utama)
- [Teknologi yang Digunakan](#️-teknologi-yang-digunakan)
- [Struktur Folder](#-struktur-folder)
- [Dataset & AI Model](#-dataset--ai-model)
- [Cara Instalasi](#️-cara-instalasi)
- [Cara Menjalankan](#-cara-menjalankan)
- [Daftar Endpoint API](#-daftar-endpoint-api)
- [Konfigurasi Environment](#-konfigurasi-environment)
- [Sumber Data BMKG](#-sumber-data-bmkg)
- [Catatan Penting](#️-catatan-penting)
- [Author](#-author)
- [Lisensi](#-lisensi)

---

## 📖 Tentang Proyek

**GeoSense AI** adalah sistem dashboard monitoring bencana berbasis web yang dirancang khusus untuk wilayah **Sumatera Utara dan Indonesia**. Sistem ini mengambil data gempa dan cuaca secara langsung dari **API publik resmi BMKG** (Badan Meteorologi, Klimatologi, dan Geofisika). Untuk modul AI/ML, sistem menggunakan dataset synthetic realistis yang dimodelkan dari pola data gempa BMKG agar proses clustering, anomaly detection, dan forecasting dapat ditampilkan secara stabil pada dashboard.

### Latar Belakang

Indonesia berada di Cincin Api Pasifik (*Ring of Fire*), menjadikannya salah satu negara paling rawan gempa bumi dan tsunami di dunia. Sumatera Utara secara khusus memiliki risiko seismik tinggi karena berada di dekat zona subduksi lempeng Indo-Australia. GeoSense AI hadir untuk mempermudah pemantauan bencana secara terpadu dalam satu antarmuka visual yang interaktif.

### Apa yang Dipantau

| Bencana | Cakupan |
|---|---|
| 🔴 Gempa Bumi | Seluruh Indonesia (terbaru, terkini, dan yang dirasakan) |
| 🌊 Tsunami | Deteksi otomatis dari data seismik aktif |
| 🌤 Cuaca | 33 Kabupaten/Kota di Sumatera Utara |

---

## 🏗 Arsitektur Sistem

```
┌──────────────────────────────────────────────────────┐
│                    FRONTEND (Browser)                │
│  HTML5 + CSS3 + Vanilla JS + Leaflet.js + Chart.js  │
└────────────────────┬─────────────────────────────────┘
                     │ HTTP Request (localhost:5000)
┌────────────────────▼─────────────────────────────────┐
│               BACKEND (Node.js / Express)            │
│  • REST API Proxy ke BMKG                            │
│  • Smart Cache (TTL 2–10 menit)                      │
│  • Retry Otomatis (max 2x)                           │
│  • Concurrency Limiter (max 4 req paralel)           │
│  • AI Risk Classifier (Rule-based)                   │
└────────────────────┬─────────────────────────────────┘
                     │ HTTP Request
┌────────────────────▼─────────────────────────────────┐
│                  BMKG Open Data API                  │
│  • Gempa Terbaru   • Gempa Terkini                   │
│  • Gempa Dirasakan • Prakiraan Cuaca per ADM4        │
└──────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────┐
│              AI/ML PIPELINE (Offline)                │
│  Python • Scikit-learn • Pandas • NumPy • SciPy     │
│  • K-Means Clustering  • Isolation Forest            │
│  • Time-Series Forecast (3-Month Moving Average)          │
└──────────────────────────────────────────────────────┘
```

---

## ✨ Fitur Utama

### 🔴 Monitoring Gempa Bumi
- **Gempa Terbaru (Autogempa)** — Data gempa paling baru dari BMKG secara realtime, auto-refresh setiap 30 detik
- **15 Gempa Terkini** — Daftar 15 kejadian gempa terakhir lengkap dengan koordinat, magnitudo, kedalaman, dan wilayah
- **Gempa Dirasakan** — Gempa yang dilaporkan dirasakan oleh masyarakat beserta deskripsi wilayah terdampak
- **Peta Interaktif** — Marker pada peta Leaflet.js dengan warna dan ukuran berbeda berdasarkan magnitudo kejadian
- **AI Risk Classification** — Setiap gempa diberikan skor risiko 0–100 dan label: `Low` / `Moderate` / `High` / `Critical`

### 🌊 Status Tsunami
- Deteksi otomatis potensi tsunami berdasarkan parameter gempa aktif (magnitudo ≥ 6.5 atau kedalaman dangkal)
- Status real-time: **AMAN 🟢** atau **WASPADA 🔴**
- Notifikasi peringatan langsung di dashboard tanpa perlu refresh manual

### 🌤 Cuaca 33 Kabupaten/Kota Sumatera Utara
- Data prakiraan cuaca resmi BMKG untuk **33 wilayah** Sumatera Utara
- Pemilihan slot waktu prakiraan yang paling mendekati waktu saat ini (WIB) — bukan selalu slot pertama
- Menampilkan: suhu (°C), kelembapan (%), kecepatan angin, dan kondisi cuaca dengan ikon
- **Smart Cache 10 menit** untuk efisiensi request dan mencegah rate-limit BMKG

### 🤖 AI Analysis (Rule-based + ML)
- **Klasifikasi Risiko Realtime** — Setiap kejadian gempa diklasifikasikan secara otomatis berdasarkan magnitudo, kedalaman, dan jarak dari pusat populasi
- **Deteksi Anomali** — Gempa dengan magnitudo ≥ 5.5 atau kedalaman ≤ 30 km (dangkal) dikategorikan sebagai anomali
- **Risk Score** — Skor numerik 0–100 yang menggabungkan beberapa faktor seismik
- **Rekomendasi Tindakan** — Saran otomatis yang disesuaikan dengan tingkat risiko kejadian

### 📊 Visualisasi Data
- **Chart Aktivitas Mingguan** — Grafik frekuensi gempa per hari menggunakan Chart.js
- **Chart Riwayat Tsunami** — Riwayat status potensi tsunami dalam periode waktu tertentu
- **Grafik Cuaca** — Perbandingan suhu dan kelembapan antar kota di Sumatera Utara
- **Statistik Nasional** — Ringkasan total gempa, magnitudo rata-rata, dan distribusi risiko

### 🛡️ Keandalan & Keamanan Sistem
- **Retry Otomatis** — Setiap request ke BMKG diulang maksimal 2 kali jika gagal
- **Smart Cache** — Cache tidak menyimpan response yang buruk/kosong; hanya data valid yang disimpan
- **Concurrency Limit** — Maksimal 4 request paralel ke BMKG untuk mencegah pemblokiran
- **Timeout 15 Detik** — Request yang terlalu lama akan dibatalkan otomatis
- **Zero Dummy Data** — Sistem tidak pernah menampilkan data palsu; error ditampilkan secara transparan

---

## 🛠️ Teknologi yang Digunakan

### Frontend

| Teknologi | Versi | Fungsi |
|---|---|---|
| HTML5 | — | Struktur halaman dashboard |
| CSS3 | — | Styling, animasi, dan layout responsif |
| Vanilla JavaScript | ES6+ | Logika frontend, fetch API, dan DOM manipulation |
| Leaflet.js | v1.9.4 | Peta interaktif untuk visualisasi lokasi gempa |
| Chart.js | v4.4.1 | Grafik aktivitas gempa, cuaca, dan tsunami |
| Google Fonts | — | Tipografi (Space Grotesk) |
| Font Awesome | v6 | Ikon antarmuka dashboard |

### Backend

| Teknologi | Versi | Fungsi |
|---|---|---|
| Node.js | v18+ | Runtime JavaScript server-side |
| Express.js | v4.18.2 | Web framework untuk REST API |
| Axios | v1.7.0 | HTTP client untuk request ke API BMKG |
| CORS | v2.8.5 | Mengatasi Cross-Origin Resource Sharing |
| Nodemon | v3.1.0 | Auto-restart server saat development |

### AI / Machine Learning

| Library | Versi | Fungsi |
|---|---|---|
| Python | 3.x | Runtime script AI/ML |
| Pandas | — | Manipulasi dan analisis dataset CSV |
| NumPy | — | Komputasi numerik dan array operations |
| Scikit-learn | — | K-Means Clustering, Isolation Forest, StandardScaler |
| SciPy | — | Analisis statistik dan time-series |

---

## 📁 Struktur Folder

```
GeoSense_AI/
│
├── 📂 ai_model/
│   ├── training.py              # ⭐ Script utama pipeline AI/ML
│   ├── anomaly_result.json      # Hasil deteksi anomali (50 kejadian dari 1000 data)
│   ├── clustering_result.json   # Hasil K-Means clustering (K=4, Silhouette=0.348)
│   ├── forecast_result.json     # Hasil prediksi time-series aktivitas gempa
│   └── summary_stats.json       # Statistik ringkasan dataset (1000 records, 2020–2026)
│
├── 📂 backend/
│   ├── 📂 data/
│   │   └── sumut-regions.js     # Data 33 Kab/Kota Sumut (kode ADM4, koordinat)
│   ├── .env.example             # Template konfigurasi environment variable
│   ├── package.json             # Konfigurasi proyek dan dependensi Node.js
│   ├── package-lock.json        # Lock file dependensi
│   └── server.js                # ⭐ File utama backend Express.js (v2.1.0)
│
├── 📂 dataset/
│   ├── raw_data.csv             # Dataset gempa mentah (belum dibersihkan)
│   └── clean_data.csv           # Dataset gempa bersih (1000 records, siap training)
│
├── 📂 frontend/
│   ├── index.html               # ⭐ Halaman utama dashboard
│   ├── style.css                # Stylesheet lengkap dashboard
│   └── script.js                # ⭐ Logika frontend utama
│
├── 📂 paper/
│   ├── final_paper.docx         # Source paper akademik proyek
│   └── final_paper.pdf          # Versi PDF siap dikumpulkan
│
└── README.md                    # Dokumentasi ini
```

---

## 🤖 Dataset & AI Model

### Dataset Gempa

Dataset berisi **1.000 rekaman gempa** dari tahun **2020 hingga April 2026**, mencakup wilayah Sumatera Utara dan sekitarnya.

**Fitur Dataset:**

| Kolom | Keterangan |
|---|---|
| `date` | Tanggal kejadian gempa |
| `latitude` / `longitude` | Koordinat episenter |
| `magnitude` | Kekuatan gempa (2.0 – 8.2 skala Richter) |
| `depth_km` | Kedalaman gempa (5.1 – 648.5 km) |
| `risk_score` | Skor risiko AI (0–100) |
| `distance_from_medan_km` | Jarak dari Kota Medan |
| `zone` | Zona seismik wilayah |
| `energy_index` | Indeks energi seismik |

**Statistik Dataset:**

| Parameter | Nilai |
|---|---|
| Total Rekaman | 1.000 kejadian |
| Periode Data | 1 Jan 2020 – 27 Apr 2026 |
| Magnitudo Rata-rata | 3.88 SR |
| Magnitudo Maksimum | 8.2 SR |
| Kedalaman Rata-rata | 146.49 km |
| Kejadian Low Risk | 594 (59.4%) |
| Kejadian Moderate Risk | 371 (37.1%) |
| Kejadian High Risk | 23 (2.3%) |
| Kejadian Critical Risk | 12 (1.2%) |
| Anomali Terdeteksi | 50 kejadian |
| Alert Tsunami | 12 kejadian |

**Distribusi Zona Seismik:**

| Zona | Jumlah Kejadian |
|---|---|
| Barat Aceh | 142 |
| Nias – Simeulue | 125 |
| Padang – Mentawai | 123 |
| Samudra Hindia Barat | 108 |
| Selat Sunda | 96 |
| Tapanuli Selatan | 96 |
| Kepulauan Batu | 86 |
| Karo – Sinabung | 84 |
| Mandailing Natal | 80 |
| Labuhan Batu | 60 |

---

### Catatan Dataset AI/ML

Dashboard real-time menggunakan API BMKG, sedangkan pipeline AI/ML offline menggunakan dataset synthetic realistis sebanyak 1.000 baris. Pemisahan ini penting agar klaim sistem tetap akurat: data BMKG digunakan untuk monitoring live, sementara dataset synthetic digunakan untuk simulasi analisis historis dan model AI/ML.

### Pipeline AI/ML (`ai_model/training.py`)

Script training menjalankan tiga tahap pipeline secara berurutan:

#### 1. K-Means Clustering
Mengelompokkan kejadian gempa berdasarkan karakteristik seismik dan risiko operasional menggunakan algoritma **K-Means**. Fitur yang digunakan: `magnitude`, `depth_km`, `risk_score`, dan `distance_from_medan_km`. Fitur `latitude` dan `longitude` tidak dipakai langsung pada versi ini agar cluster tidak hanya terpecah oleh posisi geografis ekstrem; jarak dari Medan digunakan sebagai fitur lokasi yang lebih mudah dijelaskan pada dashboard.

- Normalisasi fitur menggunakan `StandardScaler`
- Evaluasi K menggunakan **Silhouette Score** pada K=2–7
- **Hasil**: K=4 dengan Silhouette Score = **0.3484**
- Label klaster baru: `Shallow Moderate-Risk Cluster`, `Deep Low-Risk Cluster`, `High-Magnitude Alert Cluster`, dan `Distant Offshore Cluster`
- Distribusi klaster: 482 shallow moderate-risk, 280 deep low-risk, 142 high-magnitude alert, dan 96 distant offshore

#### 2. Anomaly Detection (Isolation Forest)
Mendeteksi kejadian gempa yang bersifat anomali (tidak biasa) menggunakan **Isolation Forest**.

- Fitur: `magnitude`, `depth_km`, `risk_score`, `energy_index`
- Contamination rate: 5%
- **Hasil**: 50 dari 1.000 kejadian terdeteksi sebagai anomali

#### 3. Time-Series Forecasting
Memprediksi tren aktivitas gempa menggunakan **3-Month Moving Average** berbasis data time-series bulanan.

- Agregasi data per bulan
- Prediksi 3 bulan ke depan dari data terakhir
- Output disimpan ke `forecast_result.json`

Cara menjalankan ulang pipeline:
```bash
pip install pandas numpy scikit-learn scipy
python ai_model/training.py
```

---

## ⚙️ Cara Instalasi

### Prasyarat

Pastikan sudah terinstall:
- **Node.js** versi 18 atau lebih baru → [nodejs.org](https://nodejs.org)
- **npm** (sudah otomatis ikut saat install Node.js)
- **Python 3.x** (opsional, hanya diperlukan untuk menjalankan ulang AI training)

### Langkah Instalasi Backend

```bash
# 1. Masuk ke folder backend
cd backend

# 2. Install semua dependensi Node.js
npm install
```

Proses ini hanya perlu dilakukan sekali. Semua package akan diunduh ke folder `node_modules/`.

### Instalasi Python (Opsional — untuk AI Training)

```bash
pip install pandas numpy scikit-learn scipy
```

---

## ▶️ Cara Menjalankan

### Langkah 1 — Jalankan Backend Server

```bash
cd backend
npm start
```

Jika berhasil, terminal akan menampilkan:

```
╔════════════════════════════════════════╗
║  GeoSense AI — BMKG Backend v2.0       ║
║  http://localhost:5000                 ║
║  WIB: 09.00.00                         ║
╚════════════════════════════════════════╝
```

> ⚠️ **Jangan tutup terminal ini** selama menggunakan dashboard.

### Langkah 2 — Buka Dashboard di Browser

Buka file `frontend/index.html` langsung di browser (Chrome/Edge/Firefox):

- Double-click file `index.html` dari File Explorer, **atau**
- Drag file `index.html` ke jendela browser

> ✅ Dashboard akan otomatis terhubung ke backend di `localhost:5000`.

### Mode Development (Auto-Restart)

Jika ingin backend otomatis restart saat ada perubahan file:

```bash
cd backend
npm run dev
```

### Menjalankan Ulang AI Training (Opsional)

```bash
python ai_model/training.py
```

Output baru akan menggantikan file JSON di folder `ai_model/`.

---

## 🔌 Daftar Endpoint API

Base URL: `http://localhost:5000`

### Gempa Bumi

| Method | Endpoint | Deskripsi |
|---|---|---|
| GET | `/api/earthquake/latest` | Gempa terbaru dari autogempa BMKG |
| GET | `/api/earthquake/recent` | 15 gempa terkini |
| GET | `/api/earthquake/felt` | Gempa yang dirasakan masyarakat |
| GET | `/api/disaster/summary` | Ringkasan statistik bencana nasional |

**Contoh Response `/api/earthquake/latest`:**
```json
{
  "status": "success",
  "data": {
    "Tanggal": "20 Mei 2026",
    "Jam": "08:45:23 WIB",
    "Magnitude": "4.2",
    "Kedalaman": "10 km",
    "Wilayah": "Tenggara TAPANULI SELATAN-SUMUT",
    "Lintang": "-1.47",
    "Bujur": "99.23",
    "ai_risk": "Moderate",
    "risk_score": 42
  }
}
```

### Tsunami

| Method | Endpoint | Deskripsi |
|---|---|---|
| GET | `/api/tsunami/status` | Status tsunami aktif: `AMAN` atau `WASPADA` |

### Cuaca Sumatera Utara

| Method | Endpoint | Deskripsi |
|---|---|---|
| GET | `/api/weather/sumut-regions` | Daftar 33 Kab/Kota beserta kode ADM4 |
| GET | `/api/weather/sumut` | Data cuaca semua 33 wilayah (dengan cache) |
| GET | `/api/weather/sumut?refresh=1` | Force refresh, bypass cache |
| GET | `/api/weather/region/:adm4` | Cuaca satu wilayah berdasarkan kode ADM4 |

**Contoh Request per Wilayah:**
```
GET /api/weather/region/12.12.01.1034
→ Cuaca Toba (Balige I)
```

**Contoh Response:**
```json
{
  "region": "Toba",
  "adm4": "12.12.01.1034",
  "weather": {
    "temperature": 21,
    "humidity": 85,
    "wind_speed": "10 km/h",
    "condition": "Berawan",
    "time_slot": "09:00 WIB"
  }
}
```

### Cache & Sistem

| Method | Endpoint | Deskripsi |
|---|---|---|
| GET | `/api/cache/status` | Status cache (valid/expired, waktu kedaluwarsa) |
| GET | `/api/cache/flush` | Kosongkan semua cache secara manual |

---

## 🔧 Konfigurasi Environment

Salin file `.env.example` menjadi `.env` di folder `backend/`:

```bash
cp backend/.env.example backend/.env
```

Isi variabel yang tersedia:

```env
PORT=5000               # Port server backend (default: 5000)
```

---

## 📡 Sumber Data BMKG

Semua data bersumber dari **API publik resmi BMKG** yang bebas diakses:

| Data | Endpoint BMKG |
|---|---|
| Gempa terbaru | `https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json` |
| 15 Gempa terkini | `https://data.bmkg.go.id/DataMKG/TEWS/gempaterkini.json` |
| Gempa dirasakan | `https://data.bmkg.go.id/DataMKG/TEWS/gempadirasakan.json` |
| Prakiraan cuaca | `https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4={kode}` |

---

## ⚠️ Catatan Penting

### Data Cuaca BMKG
BMKG **tidak menyediakan data cuaca current secara realtime** melalui API publik. Yang tersedia adalah **prakiraan (forecast)** per interval 3 jam: 00:00, 03:00, 06:00, 09:00, 12:00, 15:00, 18:00, dan 21:00 WIB.

GeoSense AI mengatasi ini dengan **memilih slot forecast yang paling mendekati waktu WIB saat ini** — sehingga data yang tampil selalu yang paling relevan dengan kondisi sekarang, bukan data statis dari awal hari.

### Suhu Toba (Balige)
Suhu Balige sekitar **21°C** adalah benar karena Balige berada di tepi Danau Toba pada ketinggian ±900 mdpl. Versi sebelumnya salah menampilkan 31°C karena selalu mengambil index pertama forecast (slot 00:00), bukan slot terdekat dengan waktu saat ini.

### Koneksi Internet
Backend memerlukan koneksi internet aktif untuk mengambil data dari server BMKG. Jika koneksi terputus, dashboard menampilkan pesan error yang transparan — **tidak ada data palsu atau dummy yang pernah ditampilkan**.

### Cache
| Data | TTL Cache |
|---|---|
| Cuaca | 10 menit |
| Gempa | 2 menit |
| Force Refresh | `?refresh=1` pada endpoint cuaca |

### Keamanan Rate-Limit BMKG
Backend menggunakan **concurrency limiter** (maks. 4 request paralel) dan **delay 600ms antar batch** untuk memastikan server tidak diblokir oleh BMKG akibat terlalu banyak request dalam waktu singkat.

---

## 👨‍💻 Author

**Aldy Putra Manurung, Manasse Givtauli Gutom, Dela Octavia Damanik**
Proyek: Teknologi Visualisasi Informasi (TVI)
Dashboard Monitoring Bencana Realtime BMKG — Sumatera Utara & Indonesia

---

## 📄 Lisensi

Proyek ini dibuat untuk keperluan **akademik**. Data bersumber dari BMKG Indonesia yang bersifat publik dan terbuka untuk digunakan.

---

<div align="center">

**GeoSense AI** — Melindungi masyarakat lewat informasi yang cepat dan akurat.

*Data dari BMKG Indonesia • Dibuat dengan ❤️ untuk Sumatera Utara*

</div>
