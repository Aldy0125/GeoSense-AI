# GeoSense AI

**Dasbor pemantauan gempa bumi, potensi tsunami, dan cuaca di Indonesia**

GeoSense AI adalah dasbor interaktif berbasis web yang mengintegrasikan data gempa bumi, status potensi tsunami, dan prakiraan cuaca dari BMKG. Sistem ini juga dilengkapi modul AI/ML untuk analisis data historis sintetis, yaitu pengelompokan, deteksi anomali, dan perkiraan aktivitas gempa.

> Catatan penting: sistem ini dibuat untuk kebutuhan akademik dan visualisasi data. GeoSense AI bukan sistem peringatan dini resmi. Informasi kebencanaan resmi tetap mengacu pada BMKG dan lembaga pemerintah terkait.

---

## Anggota Kelompok

| No | Nama | Email | Afiliasi |
|---|---|---|---|
| 1 | Aldy Putra Manurung | alldymanurung25@email.com | Program Studi Teknik Elektro, Fakultas Informatika dan Teknik Elektro, Institut Teknologi Del |
| 2 | Manasse Givtauli Gultom | givtauli@gmail.com | Program Studi Teknik Elektro, Fakultas Informatika dan Teknik Elektro, Institut Teknologi Del |
| 3 | Dela Octavia Damanik | delaoctaviadamanik0@gmail.com | Program Studi Teknik Elektro, Fakultas Informatika dan Teknik Elektro, Institut Teknologi Del |

**Afiliasi lengkap:** Program Studi Teknik Elektro, Fakultas Informatika dan Teknik Elektro, Institut Teknologi Del, Laguboti, Indonesia.

---

## Daftar Isi

- [Tentang Proyek](#tentang-proyek)
- [Fitur Utama](#fitur-utama)
- [Arsitektur Sistem](#arsitektur-sistem)
- [Teknologi yang Digunakan](#teknologi-yang-digunakan)
- [Struktur Folder](#struktur-folder)
- [Dataset dan AI/ML](#dataset-dan-aiml)
- [Cara Instalasi](#cara-instalasi)
- [Cara Menjalankan](#cara-menjalankan)
- [Endpoint API](#endpoint-api)
- [Sumber Data](#sumber-data)
- [Luaran Proyek](#luaran-proyek)
- [Catatan Penting](#catatan-penting)

---

## Tentang Proyek

GeoSense AI dikembangkan sebagai proyek akhir mata kuliah **Teknik Visualisasi Interaktif**. Proyek ini bertujuan untuk membangun dasbor interaktif yang tidak hanya menampilkan data mentah, tetapi juga mengolah data melalui tahapan pembersihan, analisis dengan model, penyajian melalui API, dan visualisasi.

Sistem ini memiliki dua sumber data utama:

1. **Data terkini dari API BMKG**  
   Digunakan untuk menampilkan gempa terbaru, gempa terkini, gempa dirasakan, potensi tsunami, dan prakiraan cuaca Sumatera Utara.

2. **Dataset sintetis realistis**  
   Digunakan untuk analisis lokal, seperti pengelompokan, deteksi anomali, dan peramalan. Dataset ini dibuat menyerupai karakteristik data gempa agar model dapat diuji dan divisualisasikan secara stabil.

---

## Fitur Utama

### 1. Dasbor pemantauan gempa

- Menampilkan data gempa terbaru dari BMKG.
- Menampilkan daftar 15 gempa terkini.
- Menampilkan data gempa yang dirasakan masyarakat.
- Menyediakan peta interaktif berbasis Leaflet.js.
- Marker peta dibedakan berdasarkan magnitudo.
- Menyediakan ringkasan jumlah gempa, magnitudo tertinggi, dan status potensi tsunami.

### 2. Sistem Peringatan Tsunami

- Menampilkan status potensi tsunami berdasarkan parameter gempa aktif.
- Status ditampilkan dalam bentuk indikator aman atau waspada.
- Riwayat potensi tsunami divisualisasikan dalam dasbor.

### 3. Pemantauan cuaca Sumatera Utara

- Menampilkan prakiraan cuaca untuk 33 kabupaten/kota di Sumatera Utara.
- Menampilkan suhu, kelembapan, kecepatan angin, kondisi cuaca, dan waktu prakiraan.
- Menyediakan fitur pencarian kabupaten/kota.
- Menggunakan cache agar request ke API BMKG lebih efisien.

### 4. Statistik dan Visualisasi AI

- Distribusi magnitudo gempa.
- Sebaran kejadian gempa per wilayah.
- Tren aktivitas gempa 30 hari.
- Perbandingan suhu dan kelembapan wilayah Sumatera Utara.
- Heatmap aktivitas gempa.

### 5. Modul AI/ML

- **Pengelompokan K-Means** untuk mengelompokkan karakteristik gempa.
- **Isolation Forest dan Z-Score** untuk mendeteksi anomali gempa.
- **Rata-rata bergerak tiga bulan** untuk memperkirakan tren aktivitas gempa.
- **Risk Score** untuk mendukung interpretasi risiko kejadian gempa.

---

## Arsitektur Sistem

```text
Sumber data
│
├── BMKG API
│   ├── Gempa terbaru
│   ├── Gempa terkini
│   ├── Gempa dirasakan
│   └── Prakiraan cuaca Sumatera Utara
│
└── Data gempa sintetis
    ├── raw_data.csv
    └── clean_data.csv

        ↓

Layanan API
Node.js + Express.js

        ↓

Modul pengolahan AI
Python + Scikit-learn
K-Means | Isolation Forest | Z-Score | Moving Average

        ↓

Rute REST API
/data | /summary | /prediction | /anomaly | /clustering | /visualization

        ↓

Dasbor pengguna
HTML | CSS | JavaScript | Leaflet.js | Chart.js
```

---

## Teknologi yang Digunakan

### Antarmuka pengguna

| Teknologi | Fungsi |
|---|---|
| HTML5 | Struktur halaman dasbor |
| CSS3 | Styling, layout, animasi, dan responsivitas |
| JavaScript | Logika interaktif dasbor dan fetch API |
| Leaflet.js | Visualisasi peta gempa |
| Chart.js | Grafik dan visualisasi data |
| Font Awesome | Ikon antarmuka |
| Google Fonts | Tipografi dasbor |

### Layanan sisi server

| Teknologi | Fungsi |
|---|---|
| Node.js | Lingkungan untuk menjalankan layanan |
| Express.js | REST API server |
| Axios | Request data ke API BMKG |
| CORS | Mengizinkan akses antarmuka ke layanan |
| Nodemon | Auto-restart saat development |

### AI/ML

| Teknologi | Fungsi |
|---|---|
| Python | Bahasa utama pipeline AI/ML |
| Pandas | Manipulasi dataset |
| NumPy | Komputasi numerik |
| Scikit-learn | K-Means, Isolation Forest, StandardScaler |
| SciPy | Analisis statistik pendukung |

---

## Struktur Folder

Pada versi repositori ini, berkas sumber dan data berada di direktori utama (root).

```text
GeoSense-AI/
├── server.js
├── sumut-regions.js
├── package.json
├── package-lock.json
├── .env.example
├── index.html
├── script.js
├── style.css
├── raw_data.csv
├── clean_data.csv
├── training.py
├── anomaly_result.json
├── clustering_result.json
├── forecast_result.json
├── summary_stats.json
├── tests/
│   └── local-artifacts.test.js
├── paper.pdf
├── Jurnal_GeoSense_AI.pdf
├── GeoSense_AI_Final_Presentation.pptx
└── README.md
```

---

## Dataset dan AI/ML

### Dataset

Dataset AI/ML terdiri dari dua file utama:

| File | Keterangan |
|---|---|
| `raw_data.csv` | Dataset mentah berisi nilai kosong dan karakteristik realistis |
| `clean_data.csv` | Dataset hasil pembersihan dan pembentukan variabel |

Ringkasan dataset:

| Parameter | Nilai |
|---|---|
| Jumlah data | 1.000 baris |
| Jumlah kolom data mentah | 19 kolom |
| Jumlah kolom data bersih | 35 kolom |
| Periode data | 1 Januari 2020 – 27 April 2026 |
| Magnitudo minimum | 2.0 |
| Magnitudo maksimum | 8.2 |
| Rata-rata magnitudo | 3.88 |
| Kedalaman minimum | 5.1 km |
| Kedalaman maksimum | 648.5 km |
| Rata-rata kedalaman | 146.49 km |

Missing value pada data mentah:

| Kolom | Jumlah Missing Value |
|---|---:|
| `magnitude` | 16 |
| `depth_km` | 15 |
| `felt_scale` | 12 |

Feature engineering pada data bersih mencakup:

- `magnitude_sq`
- `depth_mag_ratio`
- `energy_index`
- `is_shallow`
- `is_high_mag`
- `risk_score`
- `risk_level`
- `cluster`
- `cluster_label`
- `anomaly_if`
- `anomaly_zscore`
- `anomaly_combined`

### Hasil AI/ML

#### Pengelompokan dengan K-Means

| Parameter | Nilai |
|---|---|
| Metode | Pengelompokan K-Means |
| Fitur | `magnitude`, `depth_km`, `risk_score`, `distance_from_medan_km` |
| Jumlah cluster | 4 |
| Silhouette Score | 0.3484 |

Distribusi cluster:

| Cluster | Jumlah Data |
|---|---:|
| Shallow Moderate-Risk Cluster | 482 |
| Deep Low-Risk Cluster | 280 |
| High-Magnitude Alert Cluster | 142 |
| Distant Offshore Cluster | 96 |

#### Deteksi anomali

| Parameter | Nilai |
|---|---|
| Metode | Isolation Forest + Z-Score |
| Contamination | 5% |
| Z-Score threshold | 2.5 |
| Total anomali | 50 kejadian |
| Persentase anomali | 5.0% |

#### Peramalan

| Parameter | Nilai |
|---|---|
| Metode | Rata-rata bergerak tiga bulan |
| Jumlah data bulanan historis | 76 bulan |
| Periode prediksi | Mei 2026 – Juli 2026 |

Forecast aktivitas gempa:

| Periode | Prediksi Jumlah Gempa | Prediksi Rata-rata Magnitudo |
|---|---:|---:|
| 2026-05 | 12.6 | 4.14 |
| 2026-06 | 13.8 | 4.08 |
| 2026-07 | 12.5 | 3.97 |

---

## Cara Instalasi

### Prasyarat

Pastikan perangkat sudah memiliki:

- Node.js versi 18 atau lebih baru
- npm
- Python 3.x, opsional untuk menjalankan ulang training AI/ML
- Browser modern seperti Chrome, Edge, atau Firefox

### Pemasangan layanan sisi server

```bash
npm ci
```

### Pemasangan pustaka Python (opsional)

```bash
pip install pandas numpy scikit-learn scipy
```

---

## Cara Menjalankan

### 1. Jalankan layanan sisi server

```bash
npm start
```

Layanan dapat diakses di alamat berikut.

```text
http://localhost:5000
```

Mode development:

```bash
npm run dev
```

### 2. Jalankan antarmuka

Ada dua cara yang bisa digunakan.

#### Opsi A: Menggunakan Live Server di VS Code

1. Buka folder proyek di VS Code.
2. Klik kanan file `index.html` di direktori utama.
3. Pilih **Open with Live Server**.

Alamat bawaan antarmuka

```text
http://127.0.0.1:5500/index.html
```

#### Opsi B: Membuka File Langsung

Buka file berikut di browser:

```text
index.html
```

Pastikan backend tetap aktif agar data API dapat dimuat.

### 3. Ulangi pelatihan model (opsional)

Dari root folder proyek:

```bash
python training.py
```

Output akan memperbarui `clean_data.csv` dan berkas berikut di direktori utama. Gunakan salinan terpisah jika ingin menjaga hasil yang sudah tercatat:

- `anomaly_result.json`
- `clustering_result.json`
- `forecast_result.json`
- `summary_stats.json`

---

### 4. Tes regresi lokal

Dari direktori utama setelah `npm ci`:

```bash
npm test
```

Tes menjalankan server lokal pada port sementara, membaca pemetaan wilayah, CSV, dan hasil model JSON dari root bahkan saat direktori kerja berbeda. Request eksternal diblokir; tes tidak menghubungi BMKG.

---

## Endpoint API

Base URL:

```text
http://localhost:5000
```

Field waktu buatan server seperti `serverTime` dan `fetchedAt` menggunakan ISO 8601 dengan offset WIB eksplisit `+07:00` (contoh: `2026-01-01T07:00:00.000+07:00` mewakili `2026-01-01T00:00:00.000Z`). Klien dapat menggunakan `Date.parse()` tanpa menambah atau mengurangi tujuh jam. Waktu kejadian dan prakiraan asli dari BMKG tetap dipertahankan.

Tes API juga memeriksa timestamp tersebut melalui data lokal dan respons BMKG tiruan, tanpa menghubungi layanan eksternal.

### Endpoint Umum

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/` | Informasi status backend |
| GET | `/api/disaster/summary` | Ringkasan data bencana |

### Endpoint Gempa

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/earthquake/latest` | Mengambil data gempa terbaru dari BMKG |
| GET | `/api/earthquake/recent` | Mengambil 15 data gempa terkini |
| GET | `/api/earthquake/felt` | Mengambil data gempa yang dirasakan |
| GET | `/api/earthquake` | Endpoint gabungan data gempa |

### Endpoint Tsunami

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/tsunami/status` | Mengambil status potensi tsunami |

### Endpoint Cuaca

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/weather/sumut-regions` | Mengambil daftar 33 kabupaten/kota Sumatera Utara |
| GET | `/api/weather/sumut` | Mengambil data cuaca seluruh wilayah Sumatera Utara |
| GET | `/api/weather/sumut?refresh=1` | Force refresh data cuaca |
| GET | `/api/weather/region/:adm4` | Mengambil data cuaca berdasarkan kode ADM4 |

Nilai numerik cuaca yang sah, termasuk nol, dipertahankan sebagai angka JSON. Nilai kosong, tidak terbatas, atau bukan angka menjadi `null`. Jika suhu, kelembapan, kecepatan angin, atau kondisi cuaca tidak cukup untuk menghitung skor simulasi, API mengembalikan data prakiraan yang tersedia dengan `ai: null`; tidak ada skor yang dihitung. Hal ini berlaku untuk rute satu wilayah maupun agregat. Skor simulasi bukan penilaian keselamatan atau peringatan resmi BMKG.

### Endpoint Cache

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/cache/status` | Melihat status cache |
| GET | `/api/cache/flush` | Menghapus cache manual |

### Endpoint Dataset dan AI/ML

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/data/raw` | Mengambil data mentah |
| GET | `/api/data/clean` | Mengambil data hasil preprocessing |
| GET | `/api/summary` | Mengambil statistik ringkas dataset |
| GET | `/api/prediction` | Mengambil hasil forecasting |
| GET | `/api/anomaly` | Mengambil hasil deteksi anomali |
| GET | `/api/clustering` | Mengambil hasil clustering |
| GET | `/api/visualization` | Mengambil data siap visualisasi |

Rute dataset mentah dan bersih menerima `limit` (1–1000, bawaan 100) dan `offset` (bilangan bulat nonnegatif yang aman di JavaScript, bawaan 0). Rute bersih juga menerima filter teks tunggal `zone` (pencarian tanpa membedakan kapital) dan `risk` (pencocokan persis). Filter diterapkan sebelum paginasi; `total` adalah jumlah baris yang cocok. Nilai tidak valid atau parameter berulang menghasilkan HTTP 400; offset setelah akhir data menghasilkan daftar kosong.


---

## Sumber Data

### BMKG Open Data

| Jenis Data | Endpoint |
|---|---|
| Gempa terbaru | `https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json` |
| Gempa terkini | `https://data.bmkg.go.id/DataMKG/TEWS/gempaterkini.json` |
| Gempa dirasakan | `https://data.bmkg.go.id/DataMKG/TEWS/gempadirasakan.json` |
| Prakiraan cuaca | `https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4={kode_adm4}` |

### Dataset AI/ML

Dataset AI/ML pada direktori utama merupakan dataset sintetis realistis untuk kebutuhan akademik, simulasi analisis historis, dan evaluasi model. Dataset ini tidak digunakan sebagai pengganti data resmi BMKG.

---

## Luaran Proyek

| Berkas | Isi |
|---|---|
| `raw_data.csv`, `clean_data.csv` | Data mentah dan data hasil preprocessing |
| `server.js`, `sumut-regions.js` | Source code backend dan API |
| `index.html`, `script.js`, `style.css` | Source code dasbor interaktif |
| `training.py`, berkas hasil JSON | Script training dan output AI/ML |
| `paper.pdf` | Paper akademik proyek TVI |
| `Jurnal_GeoSense_AI.pdf` | Artikel jurnal SIMKOM |
| `GeoSense_AI_Final_Presentation.pptx` | Slide presentasi final |

---

## Catatan Penting

1. Dasbor menggunakan API BMKG untuk data terkini.
2. Modul AI/ML menggunakan dataset sintetis realistis untuk simulasi analisis historis.
3. Sistem ini bukan sistem peringatan resmi bencana.
4. Backend harus dijalankan terlebih dahulu sebelum dasbor dibuka.
5. Folder `node_modules/` tidak disertakan di repository. Jalankan `npm ci` untuk menginstal dependensi.
6. File `.env` tidak disertakan. Gunakan `.env.example` sebagai contoh konfigurasi.
7. Jika API BMKG tidak merespons, dasbor akan menampilkan pesan kesalahan secara transparan dan tidak mengganti data dengan data palsu.

---

## Catatan sebelum mengunggah ke GitHub

Kecualikan berkas dan folder berikut saat mengunggah proyek.

- `node_modules/`
- `.env`
- file sementara Word seperti `~$nama_file.docx`
- file ZIP revisi lama

Contoh perintah untuk repositori baru

```bash
git init
git add .
git commit -m "Initial commit GeoSense AI final project"
git branch -M main
git remote add origin https://github.com/USERNAME/NAMA_REPO.git
git push -u origin main
```

Ganti `USERNAME` dan `NAMA_REPO` dengan nama akun GitHub dan repositori tujuan.

---

## Lisensi

Proyek ini dibuat untuk kebutuhan akademik mata kuliah Teknik Visualisasi Interaktif. Penggunaan ulang kode, data, atau dokumen harus mencantumkan sumber dan tetap memperhatikan ketentuan penggunaan data dari BMKG.
