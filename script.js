/**
 * FILE: frontend/script.js
 * BMKG AI Command Center — Complete Frontend JavaScript
 * Covers: Particles, Clock, Navigation, BMKG API, Maps,
 *         Charts, Weather, AI Assistant, Notifications,
 *         Anomaly Detection, Prediction, Settings
 *
 * Author  : Aldy Putra Manurung
 * Version : 2.0.0
 * ES6+ (modern JavaScript, no framework required)
 */

'use strict';

/* ════════════════════════════════════════════════════════════
   1. CONFIGURATION — semua konstanta dan konfigurasi global
   ════════════════════════════════════════════════════════════ */
const CONFIG = {
  // BMKG API endpoints (via allorigins CORS proxy untuk browser)
  BMKG_LATEST_QUAKE  : 'https://api.allorigins.win/get?url=' + encodeURIComponent('https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json'),
  BMKG_QUAKE_LIST    : 'https://api.allorigins.win/get?url=' + encodeURIComponent('https://data.bmkg.go.id/DataMKG/TEWS/gempadirasakan.json'),
  // Backend lokal (gunakan ini jika backend Express.js berjalan)
  BACKEND_BASE       : 'http://localhost:5000/api',
  // Interval auto-refresh dalam ms
  REFRESH_INTERVAL   : 30_000,
  // Anthropic API (diisi dari .env atau bisa diisi manual untuk demo)
  ANTHROPIC_API_KEY  : '',   // ← isi key Anda di sini atau via backend
  // Versi app
  VERSION            : '2.0.0',
};

/* ════════════════════════════════════════════════════════════
   2. SEED DATA — 33 Kab/Kota Sumatera Utara + Gempa Indonesia
      Digunakan sebagai fallback jika API tidak tersedia
   ════════════════════════════════════════════════════════════ */
const SUMUT_CITIES = [
  'Medan','Binjai','Tebing Tinggi','Pematangsiantar','Tanjungbalai',
  'Sibolga','Padangsidimpuan','Gunungsitoli','Deli Serdang','Langkat',
  'Serdang Bedagai','Asahan','Labuhanbatu','Labuhanbatu Selatan',
  'Labuhanbatu Utara','Karo','Dairi','Pakpak Bharat','Samosir',
  'Tapanuli Utara','Tapanuli Tengah','Tapanuli Selatan','Padang Lawas',
  'Padang Lawas Utara','Mandailing Natal','Nias','Nias Selatan',
  'Nias Utara','Nias Barat','Humbang Hasundutan','Toba','Batubara','Simalungun',
];

const WEATHER_ICONS  = ['☀️','⛅','🌤','🌥','☁️','🌦','🌧','⛈','🌩','🌨'];
const WEATHER_CONDS  = ['Cerah','Cerah Berawan','Berawan','Mendung','Hujan Ringan','Hujan Sedang','Hujan Lebat','Berawan Tebal'];

/** Seed gempa realistis sebagai fallback */
const SEED_QUAKES = [
  { Magnitude:'5.2', Kedalaman:'10 km', Wilayah:'Tenggara Nias, Sumatera Utara',          Potensi:'Tidak berpotensi tsunami', Lintang:'-0.87', Bujur:'98.12',  Waktu:'2025-01-15 07:23:14 WIB' },
  { Magnitude:'4.8', Kedalaman:'33 km', Wilayah:'Barat Daya Mentawai, Sumatera Barat',    Potensi:'Tidak berpotensi tsunami', Lintang:'-2.45', Bujur:'99.78',  Waktu:'2025-01-15 06:11:05 WIB' },
  { Magnitude:'3.9', Kedalaman:'5 km',  Wilayah:'Bengkulu Selatan, Bengkulu',             Potensi:'Tidak berpotensi tsunami', Lintang:'-4.21', Bujur:'102.44', Waktu:'2025-01-15 05:45:30 WIB' },
  { Magnitude:'6.1', Kedalaman:'15 km', Wilayah:'Banda Sea, Maluku',                      Potensi:'Tidak berpotensi tsunami', Lintang:'-5.67', Bujur:'128.93', Waktu:'2025-01-15 04:30:22 WIB' },
  { Magnitude:'4.5', Kedalaman:'25 km', Wilayah:'Sulawesi Tengah',                        Potensi:'Tidak berpotensi tsunami', Lintang:'-1.34', Bujur:'120.44', Waktu:'2025-01-15 03:17:45 WIB' },
  { Magnitude:'5.7', Kedalaman:'8 km',  Wilayah:'Flores, Nusa Tenggara Timur',            Potensi:'Berpotensi tsunami',       Lintang:'-8.45', Bujur:'122.67', Waktu:'2025-01-15 02:05:18 WIB' },
  { Magnitude:'3.4', Kedalaman:'12 km', Wilayah:'Jawa Barat Utara',                       Potensi:'Tidak berpotensi tsunami', Lintang:'-6.78', Bujur:'107.23', Waktu:'2025-01-15 01:33:00 WIB' },
  { Magnitude:'4.1', Kedalaman:'20 km', Wilayah:'Papua Barat',                            Potensi:'Tidak berpotensi tsunami', Lintang:'-1.89', Bujur:'133.56', Waktu:'2025-01-15 00:44:12 WIB' },
  { Magnitude:'5.0', Kedalaman:'35 km', Wilayah:'Laut Sulawesi Utara',                    Potensi:'Tidak berpotensi tsunami', Lintang:'2.34',  Bujur:'125.67', Waktu:'2025-01-14 23:55:30 WIB' },
  { Magnitude:'3.6', Kedalaman:'7 km',  Wilayah:'Lombok, Nusa Tenggara Barat',            Potensi:'Tidak berpotensi tsunami', Lintang:'-8.67', Bujur:'116.12', Waktu:'2025-01-14 22:30:00 WIB' },
  { Magnitude:'4.3', Kedalaman:'18 km', Wilayah:'Timur Laut Ambon, Maluku',               Potensi:'Tidak berpotensi tsunami', Lintang:'-3.55', Bujur:'128.78', Waktu:'2025-01-14 21:15:44 WIB' },
  { Magnitude:'2.8', Kedalaman:'6 km',  Wilayah:'Cianjur, Jawa Barat',                    Potensi:'Tidak berpotensi tsunami', Lintang:'-6.92', Bujur:'107.12', Waktu:'2025-01-14 20:02:10 WIB' },
  { Magnitude:'5.4', Kedalaman:'22 km', Wilayah:'Tenggara Palu, Sulawesi Tengah',         Potensi:'Tidak berpotensi tsunami', Lintang:'-1.12', Bujur:'120.88', Waktu:'2025-01-14 18:44:03 WIB' },
  { Magnitude:'6.3', Kedalaman:'10 km', Wilayah:'Laut Banda Utara',                       Potensi:'Berpotensi tsunami',       Lintang:'-4.45', Bujur:'128.34', Waktu:'2025-01-14 17:30:55 WIB' },
  { Magnitude:'3.2', Kedalaman:'14 km', Wilayah:'Selatan Yogyakarta, Jawa Tengah',        Potensi:'Tidak berpotensi tsunami', Lintang:'-8.13', Bujur:'110.54', Waktu:'2025-01-14 15:12:30 WIB' },
];

/* ════════════════════════════════════════════════════════════
   3. APPLICATION STATE — state management sederhana
   ════════════════════════════════════════════════════════════ */
const STATE = {
  earthquakes      : [],           // array gempa aktif (BMKG realtime)
  weatherData      : [],           // array cuaca 33 kota (BMKG realtime)
  aiPrediction     : null,         // hasil /api/prediction (Moving Average backend)
  aiAnomaly        : null,         // hasil /api/anomaly (Isolation Forest backend)
  currentPage      : 'dashboard',  // halaman aktif
  maps             : {},           // instance Leaflet per page
  mapMarkers       : {},           // markers per map instance
  charts           : {},           // instance Chart.js
  refreshTimer     : null,         // interval timer
  countdownTimer   : null,         // countdown sidebar
  countdownValue   : 30,           // detik countdown
  chartsInited     : new Set(),    // chart mana yang sudah diinit
  aiPanelOpen      : false,        // state AI panel
  settings         : {             // preferensi user
    autoRefresh    : true,
    sound          : true,
    popup          : true,
    particles      : true,
    aiEngine       : true,
  },
};

/* ════════════════════════════════════════════════════════════
   4. DOM HELPERS
   ════════════════════════════════════════════════════════════ */
/** Shortcut querySelector */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
/** Shortcut querySelectorAll */
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
/** Set inner HTML dengan aman */
const setHTML = (el, html) => { if (el) el.innerHTML = html; };
/** Set text content */
const setText = (el, txt)  => { if (el) el.textContent = txt; };

/* ════════════════════════════════════════════════════════════
   5. PARTICLES BACKGROUND
   ════════════════════════════════════════════════════════════ */
(function initParticles() {
  const canvas = $('#particles-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let particles = [];

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function mkParticle() {
    return {
      x  : Math.random() * canvas.width,
      y  : Math.random() * canvas.height,
      r  : Math.random() * 1.4 + 0.3,
      vx : (Math.random() - 0.5) * 0.28,
      vy : (Math.random() - 0.5) * 0.28,
      op : Math.random() * 0.38 + 0.08,
      col: Math.random() > 0.65
             ? '#38BDF8'
             : Math.random() > 0.5 ? '#7C3AED' : '#2563EB',
    };
  }

  function init() { particles = Array.from({ length: 110 }, mkParticle); }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0) p.x = canvas.width;
      if (p.x > canvas.width) p.x = 0;
      if (p.y < 0) p.y = canvas.height;
      if (p.y > canvas.height) p.y = 0;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.col;
      ctx.globalAlpha = p.op;
      ctx.fill();
    });

    // Garis koneksi antar partikel terdekat
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx   = particles[i].x - particles[j].x;
        const dy   = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 85) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = '#38BDF8';
          ctx.globalAlpha = (1 - dist / 85) * 0.055;
          ctx.lineWidth   = 0.5;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    }

    requestAnimationFrame(draw);
  }

  resize(); init(); draw();
  window.addEventListener('resize', () => { resize(); init(); });
})();

/* ════════════════════════════════════════════════════════════
   6. REALTIME CLOCK (WIB = UTC+7)
   ════════════════════════════════════════════════════════════ */
function updateClock() {
  const now = new Date();
  // WIB = UTC+7
  const wib = new Date(now.getTime() + 7 * 3600_000);
  const h   = String(wib.getUTCHours()).padStart(2, '0');
  const m   = String(wib.getUTCMinutes()).padStart(2, '0');
  const s   = String(wib.getUTCSeconds()).padStart(2, '0');
  setText($('#realtime-clock'), `${h}:${m}:${s} WIB`);
}
setInterval(updateClock, 1000);
updateClock();

/* ════════════════════════════════════════════════════════════
   7. NAVIGATION — Sidebar page switching
   ════════════════════════════════════════════════════════════ */
function showPage(pageId) {
  // Sembunyikan semua halaman
  $$('.page-section').forEach(s => s.classList.remove('active'));
  // Tampilkan halaman target
  const target = $(`#page-${pageId}`);
  if (target) target.classList.add('active');

  // Update nav item aktif
  $$('.nav-item').forEach(n => n.classList.remove('active'));
  $(`.nav-item[data-page="${pageId}"]`)?.classList.add('active');

  STATE.currentPage = pageId;

  // Inisialisasi konten halaman jika belum
  switch (pageId) {
    case 'gempa':    initMapGempa();     break;
    case 'statistik': initStatCharts();  break;
    case 'prediksi':  initPrediksiPage(); break;
    case 'anomali':   initAnomaliPage();  break;
  }

  // Tutup sidebar di mobile
  closeMobileSidebar();
}

// Event listener untuk semua nav item
$$('.nav-item').forEach(item => {
  item.addEventListener('click', () => {
    const page = item.dataset.page;
    if (page === 'ai') { toggleAIPanel(); return; }
    showPage(page);
  });

  // Keyboard accessibility
  item.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      item.click();
    }
  });
});

/* ════════════════════════════════════════════════════════════
   8. MOBILE SIDEBAR
   ════════════════════════════════════════════════════════════ */
const hamburgerBtn = $('#hamburger-btn');
const sidebarEl    = $('#sidebar');
const overlayEl    = $('#sidebar-overlay');

function openMobileSidebar() {
  sidebarEl.classList.add('mobile-open');
  overlayEl.classList.add('show');
  hamburgerBtn.setAttribute('aria-expanded', 'true');
}

function closeMobileSidebar() {
  sidebarEl.classList.remove('mobile-open');
  overlayEl.classList.remove('show');
  hamburgerBtn?.setAttribute('aria-expanded', 'false');
}

hamburgerBtn?.addEventListener('click', () => {
  sidebarEl.classList.contains('mobile-open')
    ? closeMobileSidebar()
    : openMobileSidebar();
});

overlayEl?.addEventListener('click', closeMobileSidebar);

/* ════════════════════════════════════════════════════════════
   9. GLOBAL SEARCH
   ════════════════════════════════════════════════════════════ */
$('#global-search')?.addEventListener('input', function () {
  const q = this.value.toLowerCase().trim();
  if (!q) return;

  // Cari di data gempa
  const found = STATE.earthquakes.find(e =>
    (e.Wilayah || '').toLowerCase().includes(q)
  );
  if (found && STATE.maps.dashboard) {
    showPage('dashboard');
    const lat = parseFloat(found.Lintang);
    const lng = parseFloat(found.Bujur);
    if (!isNaN(lat) && !isNaN(lng)) {
      STATE.maps.dashboard.setView([lat, lng], 9);
      showNotif('🔍 Lokasi Ditemukan', `M${found.Magnitude} — ${found.Wilayah}`, 'info');
    }
    return;
  }

  // Cari di data cuaca Sumut
  const city = STATE.weatherData.find(w =>
    w.city.toLowerCase().includes(q)
  );
  if (city) {
    showPage('cuaca');
    filterWeather(q);
  }
});

/* ════════════════════════════════════════════════════════════
   10. NOTIFICATION SYSTEM
   ════════════════════════════════════════════════════════════ */
/**
 * Tampilkan notifikasi popup di pojok kanan atas
 * @param {string} title  - Judul notifikasi
 * @param {string} body   - Isi pesan
 * @param {'info'|'warning'|'danger'|'success'} type
 */
function showNotif(title, body, type = 'info') {
  if (!STATE.settings.popup) return;

  const icons = { info: '📡', warning: '⚠️', danger: '🔴', success: '✅' };
  const container = $('#notif-container');
  if (!container) return;

  const el = document.createElement('div');
  el.className = 'notif-popup';
  el.innerHTML = `
    <div class="notif-popup__icon">${icons[type] || '📡'}</div>
    <div>
      <div class="notif-popup__title">${title}</div>
      <div class="notif-popup__body">${body}</div>
      <div class="notif-popup__time">${new Date().toLocaleTimeString('id-ID')} WIB</div>
    </div>
  `;
  container.appendChild(el);

  // Auto-remove setelah 5 detik
  setTimeout(() => {
    el.classList.add('removing');
    setTimeout(() => el.remove(), 300);
  }, 5000);
}

/* ════════════════════════════════════════════════════════════
   11. SOUND ALERT (Web Audio API)
      Berbunyi saat gempa ≥ 5.0 terdeteksi
   ════════════════════════════════════════════════════════════ */
function playAlertSound(magnitude) {
  if (!STATE.settings.sound) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ac   = new AudioCtx();
    const osc  = ac.createOscillator();
    const gain = ac.createGain();
    osc.connect(gain);
    gain.connect(ac.destination);
    // Frekuensi lebih tinggi untuk gempa lebih besar
    osc.frequency.value = magnitude >= 6.0 ? 660 : 440;
    gain.gain.setValueAtTime(0.15, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.6);
    osc.start(ac.currentTime);
    osc.stop(ac.currentTime + 0.6);
  } catch (_) { /* AudioContext mungkin diblokir browser */ }
}

/* ════════════════════════════════════════════════════════════
   12. BMKG API — Fetch data gempa
   ════════════════════════════════════════════════════════════ */
async function fetchEarthquakes() {
  // Animasi refresh button
  const btn = $('#refresh-quakes-btn');
  const btn2 = $('#refresh-all-quakes-btn');
  btn?.classList.add('spinning');
  btn2?.classList.add('spinning');

  try {
    // Coba fetch dari backend lokal dulu
    let data = null;
    try {
      const res = await fetch(`${CONFIG.BACKEND_BASE}/earthquake`, { signal: AbortSignal.timeout(4000) });
      if (res.ok) {
        const json = await res.json();
        if (json.data && Array.isArray(json.data)) data = json.data;
      }
    } catch (_) { /* Backend tidak tersedia, gunakan CORS proxy */ }

    // Fallback: CORS proxy ke BMKG
    if (!data) {
      try {
        const res  = await fetch(CONFIG.BMKG_QUAKE_LIST, { signal: AbortSignal.timeout(8000) });
        const json = await res.json();
        const raw  = JSON.parse(json.contents);
        data = raw?.Infogempa?.gempa || [];
        // Ambil juga gempa terbaru (autogempa)
        const resLatest  = await fetch(CONFIG.BMKG_LATEST_QUAKE, { signal: AbortSignal.timeout(5000) });
        const jsonLatest = await resLatest.json();
        const rawLatest  = JSON.parse(jsonLatest.contents);
        const latest     = rawLatest?.Infogempa?.gempa;
        if (latest) {
          // Cegah duplikat: jika sudah ada di list, jangan tambahkan lagi
          const isDuplicate = data.some(q => q.Waktu === latest.Waktu && q.Lintang === latest.Lintang);
          if (!isDuplicate) data.unshift(latest);
        }
      } catch (_) {
        // Jika semua gagal, gunakan seed data
        data = SEED_QUAKES;
      }
    }

    if (!data || data.length === 0) data = SEED_QUAKES;

    // Deteksi gempa baru (bandingkan dengan state sebelumnya)
    if (STATE.earthquakes.length > 0 && data.length > 0) {
      const prevFirst = STATE.earthquakes[0];
      const newFirst  = data[0];
      if (prevFirst.Waktu !== newFirst.Waktu) {
        // Ada gempa baru!
        const mag = parseFloat(newFirst.Magnitude);
        const type = mag >= 6.0 ? 'danger' : mag >= 5.0 ? 'warning' : 'info';
        showNotif(
          `🌍 Gempa M${newFirst.Magnitude} Terdeteksi`,
          (newFirst.Wilayah || '').substring(0, 55),
          type
        );
        if (mag >= 5.0) playAlertSound(mag);
      }
    }

    STATE.earthquakes = data.slice(0, 20); // simpan max 20
    renderAll();

  } catch (err) {
    console.error('[BMKG] Fetch error:', err);
    if (STATE.earthquakes.length === 0) STATE.earthquakes = SEED_QUAKES;
    renderAll();
  } finally {
    btn?.classList.remove('spinning');
    btn2?.classList.remove('spinning');
    // Update badge LIVE
    const badge = $('#map-live-badge');
    if (badge) {
      badge.textContent = '✓ UPDATED';
      setTimeout(() => { badge.textContent = '● LIVE'; }, 2000);
    }
  }
}

/* ════════════════════════════════════════════════════════════
   13. RENDER ALL — Panggil semua render setelah data didapat
   ════════════════════════════════════════════════════════════ */
function renderAll() {
  updateStatsCards();
  renderQuakeList('quake-list-dashboard', 8);
  renderQuakeList('quake-list-full', 20);
  renderTsunamiPanel('tsunami-panel-dashboard');
  renderTsunamiPanel('tsunami-panel-full');
  updateMapMarkers('dashboard');
  updateMapMarkers('gempa');
  setText($('#nav-quake-badge'), STATE.earthquakes.length);
}

/* ════════════════════════════════════════════════════════════
   14. STATS CARDS — Update 4 metric cards
   ════════════════════════════════════════════════════════════ */
function updateStatsCards() {
  const quakes = STATE.earthquakes;
  if (!quakes.length) return;

  // Total gempa
  setText($('#stat-gempa-count'), quakes.length);
  $('#stat-gempa-trend')?.classList.remove('skeleton');
  setHTML($('#stat-gempa-trend'),
    `<i class="fa-solid fa-arrow-trend-up"></i> ${quakes.length} gempa terdeteksi`
  );

  // Magnitudo tertinggi
  const maxQ = quakes.reduce((a, b) =>
    parseFloat(a.Magnitude) > parseFloat(b.Magnitude) ? a : b, quakes[0]
  );
  setText($('#stat-mag-max'), maxQ.Magnitude || '--');
  setHTML($('#stat-mag-loc'),
    `<i class="fa-solid fa-location-dot"></i> ${(maxQ.Wilayah || '--').substring(0, 30)}`
  );

  // Potensi tsunami
  const tsunamiCount = quakes.filter(q =>
    (q.Potensi || '').toLowerCase().includes('berpotensi tsunami') &&
    !(q.Potensi || '').toLowerCase().includes('tidak berpotensi')
  ).length;
  setText($('#stat-tsunami-count'), tsunamiCount > 0 ? tsunamiCount : '0');
  setHTML($('#stat-tsunami-status'),
    `<i class="fa-solid fa-shield-check"></i> ${tsunamiCount > 0 ? tsunamiCount + ' potensi aktif' : 'Semua zona aman'}`
  );

  // Suhu rata-rata Sumut
  if (STATE.weatherData.length) {
    const avgTemp = (STATE.weatherData.reduce((s, w) => s + w.temp, 0) / STATE.weatherData.length).toFixed(1);
    setText($('#stat-avg-temp'), `${avgTemp}°`);
    setHTML($('#stat-temp-cities'),
      `<i class="fa-solid fa-cloud-sun"></i> Rata-rata 33 Kab/Kota`
    );
  }
}

/* ════════════════════════════════════════════════════════════
   15. EARTHQUAKE UTILITIES
   ════════════════════════════════════════════════════════════ */
/** Kembalikan class CSS untuk kotak magnitudo */
function getMagClass(m) {
  const f = parseFloat(m);
  if (f < 3.0)  return 'quake-mag--low';
  if (f < 4.5)  return 'quake-mag--mid';
  if (f < 5.5)  return 'quake-mag--high';
  return 'quake-mag--extreme';
}

/** Kembalikan warna hex untuk marker peta */
function getMagColor(m) {
  const f = parseFloat(m);
  if (f < 3.0)  return '#10B981'; // hijau
  if (f < 4.5)  return '#F59E0B'; // kuning
  if (f < 5.5)  return '#EF4444'; // merah
  return '#ff0000'; // merah ekstrem
}

/** Apakah gempa berpotensi tsunami? */
function hasTsunami(q) {
  const p = (q.Potensi || '').toLowerCase();
  return p.includes('berpotensi tsunami') && !p.includes('tidak berpotensi');
}

/** Format waktu dari string BMKG menjadi singkat */
function formatTime(w) {
  if (!w) return '--';
  const parts = w.split(' ');
  // Format: "2025-01-15 07:23:14 WIB" → "07:23 WIB"
  return parts.length >= 2 ? `${parts[1].substring(0, 5)} ${parts[2] || ''}`.trim() : w;
}

/* ════════════════════════════════════════════════════════════
   16. RENDER EARTHQUAKE LIST
   ════════════════════════════════════════════════════════════ */
function renderQuakeList(containerId, maxCount) {
  const container = $(`#${containerId}`);
  if (!container) return;

  const list   = STATE.earthquakes.slice(0, maxCount);
  const hasTsu = hasTsunami; // shorthand

  const html = list.map((q, idx) => `
    <div
      class="quake-item ${idx === 0 ? 'quake-item--latest' : ''}"
      onclick="focusQuakeOnMap('${q.Lintang}','${q.Bujur}','${q.Magnitude}')"
      role="listitem"
      tabindex="0"
      aria-label="Gempa M${q.Magnitude} di ${q.Wilayah || 'N/A'}"
    >
      <div class="quake-mag ${getMagClass(q.Magnitude)}">${q.Magnitude}</div>
      <div class="quake-info">
        <div class="quake-info__loc">${q.Wilayah || 'Lokasi tidak tersedia'}</div>
        <div class="quake-info__meta">
          <span><i class="fa-solid fa-clock"></i>${formatTime(q.Waktu)}</span>
          <span><i class="fa-solid fa-arrow-down-to-line"></i>${q.Kedalaman || '--'}</span>
        </div>
      </div>
      <span class="tsunami-badge ${hasTsu(q) ? 'tsunami-badge--yes' : 'tsunami-badge--no'}">
        ${hasTsu(q) ? '⚠ TSUNAMI' : '✓ AMAN'}
      </span>
    </div>
  `).join('');

  container.innerHTML = html || '<div style="text-align:center;color:var(--text-dim);padding:24px;font-size:13px">Tidak ada data gempa</div>';
}

/** Fokuskan peta ke koordinat gempa yang diklik */
function focusQuakeOnMap(lat, lng, mag) {
  const la = parseFloat(lat), lo = parseFloat(lng);
  if (isNaN(la) || isNaN(lo)) return;
  const map = STATE.maps.dashboard || STATE.maps.gempa;
  if (map) {
    map.setView([la, lo], 9);
  }
  showPage('dashboard');
}

// Expose untuk onclick di HTML
window.focusQuakeOnMap = focusQuakeOnMap;

/* ════════════════════════════════════════════════════════════
   17. TSUNAMI PANEL
   ════════════════════════════════════════════════════════════ */
function renderTsunamiPanel(panelId) {
  const panel = $(`#${panelId}`);
  if (!panel) return;

  const tsunamiQuakes = STATE.earthquakes.filter(hasTsunami);
  const statusClass   = tsunamiQuakes.length > 0 ? 'tsunami-status-card--warning' : 'tsunami-status-card--safe';
  const icon          = tsunamiQuakes.length > 0 ? '⚠️' : '🛡️';
  const title         = tsunamiQuakes.length > 0 ? 'WASPADA — POTENSI TSUNAMI' : 'TIDAK ADA POTENSI TSUNAMI';
  const subtitle      = tsunamiQuakes.length > 0
    ? `${tsunamiQuakes.length} gempa terdeteksi berpotensi gelombang tsunami. Pantau perkembangan.`
    : 'Semua perairan Indonesia dalam kondisi aman saat ini.';

  const recentItems = STATE.earthquakes.slice(0, 4).map(q => `
    <div class="tsunami-quake-item">
      <div class="tsunami-quake-item__header">
        <span class="tsunami-quake-item__name">M${q.Magnitude} · ${(q.Wilayah || '').substring(0, 38)}</span>
        <span class="tsunami-badge ${hasTsunami(q) ? 'tsunami-badge--yes' : 'tsunami-badge--no'}" style="font-size:9px">
          ${hasTsunami(q) ? '⚠ TSUNAMI' : '✓ AMAN'}
        </span>
      </div>
      <span class="tsunami-quake-item__time">${q.Waktu || '--'}</span>
    </div>
  `).join('');

  panel.innerHTML = `
    <div class="tsunami-status-card ${statusClass}">
      <div class="tsunami-icon-big">${icon}</div>
      <div>
        <div class="tsunami-status-card__title">${title}</div>
        <div class="tsunami-status-card__sub">${subtitle}</div>
      </div>
    </div>
    ${recentItems}
  `;
}

/* ════════════════════════════════════════════════════════════
   18. LEAFLET MAP INITIALIZATION
   ════════════════════════════════════════════════════════════ */
/**
 * Inisialisasi peta Leaflet
 * @param {string} domId  - id elemen HTML
 * @param {string} key    - kunci untuk STATE.maps
 */
function initMap(domId, key) {
  if (STATE.maps[key]) return;          // sudah diinit
  const el = document.getElementById(domId);
  if (!el) return;

  const map = L.map(domId, {
    zoomControl      : true,
    attributionControl: false,
    minZoom          : 3,
    maxZoom          : 14,
  }).setView([-2.5, 118], 4);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors',
    maxZoom     : 19,
  }).addTo(map);

  STATE.maps[key]    = map;
  STATE.mapMarkers[key] = [];

  // Render marker jika data sudah ada
  updateMapMarkers(key);
}

/** Inisialisasi peta di halaman Gempa (lazy karena pakai tab) */
function initMapGempa() {
  setTimeout(() => initMap('map-gempa', 'gempa'), 80);
}

/** Update semua marker di peta */
function updateMapMarkers(key) {
  const map = STATE.maps[key];
  if (!map) return;

  // Hapus marker lama
  (STATE.mapMarkers[key] || []).forEach(m => map.removeLayer(m));
  STATE.mapMarkers[key] = [];

  STATE.earthquakes.forEach((q, idx) => {
    const lat = parseFloat(q.Lintang);
    const lng = parseFloat(q.Bujur);
    if (isNaN(lat) || isNaN(lng)) return;

    const mag      = parseFloat(q.Magnitude) || 3;
    const color    = getMagColor(q.Magnitude);
    const isLatest = idx === 0;
    const radius   = Math.max(mag * 3.2, 8) + (isLatest ? 4 : 0);

    const marker = L.circleMarker([lat, lng], {
      radius      : radius,
      fillColor   : color,
      color       : isLatest ? '#ffffff' : color,
      weight      : isLatest ? 2.5 : 1,
      opacity     : 1,
      fillOpacity : 0.75,
      className   : isLatest ? 'latest-marker-pulse' : '',
    }).addTo(map);

    // Popup info gempa
    marker.bindPopup(`
      <div style="font-family:'Space Grotesk',sans-serif;padding:14px;min-width:210px">
        <div style="font-size:15px;font-weight:700;color:#38BDF8;margin-bottom:8px">
          🌍 Magnitudo ${q.Magnitude}
        </div>
        <div style="font-size:13px;font-weight:600;margin-bottom:6px">${q.Wilayah || 'N/A'}</div>
        <div style="font-size:12px;color:#94A3B8;margin-bottom:3px">
          <i class="fa-solid fa-clock"></i> ${q.Waktu || '--'}
        </div>
        <div style="font-size:12px;color:#94A3B8;margin-bottom:3px">
          <i class="fa-solid fa-arrow-down-to-line"></i> Kedalaman: ${q.Kedalaman || '--'}
        </div>
        <div style="font-size:12px;color:#94A3B8;margin-bottom:10px">
          <i class="fa-solid fa-location-dot"></i> ${q.Lintang}°, ${q.Bujur}°
        </div>
        <div style="
          font-size:11px;padding:6px 10px;border-radius:8px;font-weight:600;
          background:${hasTsunami(q) ? 'rgba(239,68,68,.2)' : 'rgba(16,185,129,.15)'};
          color:${hasTsunami(q) ? '#FCA5A5' : '#6EE7B7'};
          border:1px solid ${hasTsunami(q) ? 'rgba(239,68,68,.35)' : 'rgba(16,185,129,.25)'}
        ">
          ${hasTsunami(q) ? '⚠️ Berpotensi Tsunami' : '✅ Tidak Berpotensi Tsunami'}
        </div>
      </div>
    `);

    STATE.mapMarkers[key].push(marker);
  });
}

/* ════════════════════════════════════════════════════════════
   19. WEATHER DATA — Realtime dari Backend BMKG
   ════════════════════════════════════════════════════════════ */

/**
 * Map kode cuaca BMKG ke emoji yang sesuai
 */
function weatherIcon(condition) {
  const c = (condition || '').toLowerCase();
  if (c.includes('petir'))                      return '⛈';
  if (c.includes('badai'))                      return '🌩';
  if (c.includes('lebat'))                      return '🌧';
  if (c.includes('sedang') && c.includes('hujan')) return '🌧';
  if (c.includes('ringan') || c.includes('hujan lokal')) return '🌦';
  if (c.includes('hujan'))                      return '🌦';
  if (c.includes('kabut') || c.includes('asap')) return '🌫';
  if (c.includes('berawan tebal'))               return '☁️';
  if (c.includes('berawan'))                     return '⛅';
  if (c.includes('cerah berawan'))               return '🌤';
  if (c.includes('cerah'))                       return '☀️';
  return '🌡';
}

/**
 * Normalisasi satu item dari response backend /api/weather/sumut
 * ke format yang dipakai STATE.weatherData (kompatibel dengan render)
 */
function normalizeBackendWeather(item) {
  const w = item.weather || {};
  return {
    city : item.city,
    area : item.representativeArea || item.city,
    adm4 : item.adm4,
    lat  : item.latitude,
    lng  : item.longitude,
    temp : w.temperature  !== null && w.temperature !== undefined ? Number(w.temperature) : null,
    hum  : w.humidity     !== null && w.humidity    !== undefined ? Number(w.humidity)    : null,
    wind : w.windSpeed    !== null && w.windSpeed   !== undefined ? Number(w.windSpeed)   : null,
    cond : w.weatherCondition || 'Tidak Diketahui',
    icon : weatherIcon(w.weatherCondition),
    time : w.localDatetime || null,
    ai   : item.ai || null,
    status: item.status,
    error : item.error || null,
  };
}

/**
 * Fetch data cuaca realtime dari backend.
 * Tidak menggunakan dummy data, tidak menggunakan seed.
 * Jika backend tidak tersedia: tampilkan pesan error, TIDAK fallback ke data palsu.
 */
async function fetchWeatherFromBackend() {
  // Tampilkan loading state
  const grid  = $('#weather-grid');
  const badge = $('#weather-count-badge');
  if (grid)  grid.innerHTML = '<p style="padding:32px;text-align:center;color:var(--text-dim)">⏳ Memuat data cuaca BMKG...</p>';
  if (badge) badge.textContent = 'Memuat...';

  try {
    const res = await fetch(`${CONFIG.BACKEND_BASE}/weather/sumut`, {
      signal: AbortSignal.timeout(120_000), // backend perlu waktu lebih lama (fetch banyak region)
    });

    if (!res.ok) throw new Error(`Backend HTTP ${res.status}`);

    const json = await res.json();
    if (!json.success) throw new Error(json.message || 'Backend error');

    const items = json.data || [];
    if (items.length === 0) throw new Error('Data cuaca kosong dari backend');

    // Normalisasi ke format STATE.weatherData
    STATE.weatherData = items.map(normalizeBackendWeather);

    // Log info cache
    const cInfo = json.cache || {};
    console.log(`[Weather] ${json.activeRegions}/${json.total} region OK | Cache: ${cInfo.status} | ${json.fetchedAt}`);

    // Render ke UI
    renderWeather(STATE.weatherData);
    updateStatsCards();

    // Tampilkan notifikasi sukses hanya jika data baru (bukan cache)
    if (cInfo.status === 'MISS-SAVED' || cInfo.status === 'MISS-NOT-SAVED') {
      showNotif('🌤 Data Cuaca Diperbarui', `${json.activeRegions} wilayah berhasil dimuat dari BMKG`, 'success');
    }

  } catch (err) {
    console.error('[Weather] Fetch gagal:', err.message);

    // TIDAK fallback ke dummy data — tampilkan error transparan ke user
    if (grid) grid.innerHTML = `
      <div style="padding:32px;text-align:center;color:var(--accent-red,#EF4444)">
        <div style="font-size:2rem;margin-bottom:8px">⚠️</div>
        <div style="font-weight:600;margin-bottom:6px">Data cuaca tidak dapat dimuat</div>
        <div style="font-size:0.82rem;color:var(--text-dim)">
          Pastikan backend server berjalan di <code>http://localhost:5000</code>
          <br>dan koneksi internet tersedia.
          <br><br><small>Error: ${err.message}</small>
        </div>
        <button onclick="fetchWeatherFromBackend()" style="
          margin-top:16px;padding:8px 18px;
          background:rgba(56,189,248,.15);border:1px solid rgba(56,189,248,.4);
          color:#38BDF8;border-radius:8px;cursor:pointer;font-size:0.85rem
        ">🔄 Coba Lagi</button>
      </div>`;
    if (badge) badge.textContent = 'Error';
    showNotif('⚠️ Data Cuaca Gagal', 'Backend tidak merespons. Cek koneksi ke server.', 'danger');
  }
}

/** Inisialisasi state cuaca — fetch dari backend realtime */
function initWeatherData() {
  // Tidak ada seed/dummy — langsung fetch backend
  fetchWeatherFromBackend();
}

/** Render weather grid — support data realtime & error state */
function renderWeather(data) {
  const grid = $('#weather-grid');
  if (!grid) return;

  const html = data.map(w => {
    // Jika region gagal fetch dari backend
    if (w.status !== 'OK' || w.temp === null) {
      return `
        <div class="weather-card weather-card--error" role="listitem" aria-label="${w.city}: tidak tersedia">
          <div class="weather-card__city">${w.city}</div>
          <div class="weather-card__icon">❌</div>
          <div class="weather-card__temp" style="font-size:.85rem;color:var(--text-dim)">Tidak Tersedia</div>
          <div class="weather-card__hum" style="font-size:.75rem;color:var(--text-dim)">${w.status || 'Error'}</div>
          <div class="weather-card__cond" style="color:var(--text-dim)">—</div>
        </div>`;
    }
    const tempStr = w.temp !== null ? Number(w.temp).toFixed(1) + '°C' : '—';
    const humStr  = w.hum  !== null ? Math.round(w.hum)  + '%'  : '—';
    const windStr = w.wind !== null ? Math.round(w.wind) + ' km/h' : '—';
    return `
      <div class="weather-card" role="listitem" aria-label="${w.city}: ${tempStr}, ${w.cond}">
        <div class="weather-card__city">${w.city}</div>
        <div class="weather-card__icon">${w.icon}</div>
        <div class="weather-card__temp">${tempStr}</div>
        <div class="weather-card__hum">💧 ${humStr}&nbsp;|&nbsp; 💨 ${windStr}</div>
        <div class="weather-card__cond">${w.cond}</div>
        ${w.time ? `<div class="weather-card__time" style="font-size:.7rem;color:var(--text-dim);margin-top:4px">📅 ${w.time.substring(11,16)} WIB</div>` : ''}
      </div>`;
  }).join('');

  grid.innerHTML = html || '<p style="padding:20px;color:var(--text-dim)">Tidak ada data cuaca</p>';

  // Update badge: tampilkan jumlah region OK
  const badge = $('#weather-count-badge');
  if (badge) {
    const okCount = data.filter(w => w.status === 'OK').length;
    badge.textContent = `${okCount}/${data.length} Wilayah`;
  }
}

/** Filter cuaca berdasarkan query */
function filterWeather(query) {
  const q      = (query || '').toLowerCase().trim();
  const result = q
    ? STATE.weatherData.filter(w => w.city.toLowerCase().includes(q))
    : STATE.weatherData;
  renderWeather(result);
}

// Event listener search cuaca
$('#weather-search-input')?.addEventListener('input', function () {
  filterWeather(this.value);
});

/* ════════════════════════════════════════════════════════════
   20. CHART.JS — Konfigurasi default dan semua chart
   ════════════════════════════════════════════════════════════ */
/** Opsi chart dasar dengan tema dark neon */
function baseChartOptions(overrides = {}) {
  return {
    responsive         : true,
    maintainAspectRatio: false,
    animation          : { duration: 800, easing: 'easeInOutQuart' },
    plugins: {
      legend: {
        display    : overrides.legend ?? false,
        labels     : { color: '#94A3B8', font: { size: 11, family: 'Space Grotesk' } },
      },
      tooltip: {
        backgroundColor : 'rgba(4,13,26,0.95)',
        borderColor     : 'rgba(56,189,248,0.4)',
        borderWidth     : 1,
        titleColor      : '#38BDF8',
        bodyColor       : '#94A3B8',
        padding         : 10,
        cornerRadius    : 8,
      },
    },
    scales: overrides.noScales ? undefined : {
      x: {
        grid : { color: 'rgba(56,189,248,0.06)' },
        ticks: { color: '#475569', font: { size: 11 } },
        border: { color: 'rgba(56,189,248,0.1)' },
        ...overrides.xScale,
      },
      y: {
        grid : { color: 'rgba(56,189,248,0.06)' },
        ticks: { color: '#475569', font: { size: 11 } },
        border: { color: 'rgba(56,189,248,0.1)' },
        ...overrides.yScale,
      },
    },
    ...overrides.extra,
  };
}

/** Buat chart — jaga agar tidak double-init */
function createChart(id, config) {
  if (STATE.chartsInited.has(id)) return;
  const canvas = $(`#${id}`);
  if (!canvas) return;
  STATE.charts[id] = new Chart(canvas, config);
  STATE.chartsInited.add(id);
}

/** ── Chart: Aktivitas gempa 7 hari ── */
function initWeeklyChart() {
  const labels = ['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'];
  const data   = [8, 12, 6, 15, 9, 11, 7];

  createChart('chart-weekly-quakes', {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label          : 'Jumlah Gempa',
        data,
        borderColor    : '#38BDF8',
        backgroundColor: 'rgba(56,189,248,0.07)',
        tension        : 0.45,
        fill           : true,
        pointBackgroundColor: '#38BDF8',
        pointBorderColor    : '#040d1a',
        pointRadius         : 5,
        pointHoverRadius    : 7,
        borderWidth         : 2.5,
      }],
    },
    options: baseChartOptions(),
  });
}

/** ── Chart: Riwayat tsunami 30 hari ── */
function initTsunamiHistoryChart() {
  const labels = Array.from({ length: 30 }, (_, i) => `${i + 1}`);
  const data   = Array.from({ length: 30 }, () =>
    Math.random() > 0.88 ? Math.floor(Math.random() * 3) + 1 : 0
  );

  createChart('chart-tsunami-history', {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label          : 'Potensi Tsunami',
        data,
        backgroundColor: data.map(v => v > 0 ? 'rgba(239,68,68,0.7)' : 'rgba(16,185,129,0.28)'),
        borderRadius   : 4,
        borderSkipped  : false,
      }],
    },
    options: baseChartOptions({
      xScale: { ticks: { font: { size: 9 }, autoSkip: true, maxTicksLimit: 10 } },
    }),
  });
}

/** ── Chart Statistik: Distribusi magnitudo ── */
function initMagDistChart() {
  createChart('chart-magnitude-dist', {
    type: 'bar',
    data: {
      labels  : ['< 2.0', '2.0–2.9', '3.0–3.9', '4.0–4.9', '5.0–5.9', '≥ 6.0'],
      datasets: [{
        label          : 'Frekuensi',
        data           : [3, 18, 42, 28, 12, 4],
        backgroundColor: [
          'rgba(16,185,129,0.6)','rgba(56,189,248,0.6)','rgba(37,99,235,0.6)',
          'rgba(124,58,237,0.6)','rgba(245,158,11,0.6)','rgba(239,68,68,0.75)',
        ],
        borderRadius   : 7,
        borderSkipped  : false,
      }],
    },
    options: baseChartOptions(),
  });
}

/** ── Chart Statistik: Sebaran per wilayah (donut) ── */
function initRegionChart() {
  createChart('chart-region-dist', {
    type: 'doughnut',
    data: {
      labels  : ['Sumatera','Jawa','Sulawesi','NTT/NTB','Maluku/Papua','Kalimantan'],
      datasets: [{
        data           : [28, 22, 19, 15, 12, 4],
        backgroundColor: ['#2563EB','#38BDF8','#7C3AED','#F59E0B','#10B981','#EF4444'],
        borderColor    : '#040d1a',
        borderWidth    : 3,
        hoverOffset    : 6,
      }],
    },
    options: {
      ...baseChartOptions({ legend: true, noScales: true }),
      cutout: '62%',
    },
  });
}

/** ── Chart Statistik: Tren 30 hari ── */
function init30DayChart() {
  const labels = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - 29 + i);
    return `${d.getDate()}/${d.getMonth() + 1}`;
  });
  const data = Array.from({ length: 30 }, () => Math.floor(Math.random() * 15) + 2);

  createChart('chart-30day-trend', {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label          : 'Gempa',
        data,
        borderColor    : '#7C3AED',
        backgroundColor: 'rgba(124,58,237,0.07)',
        tension        : 0.4,
        fill           : true,
        pointRadius    : 3,
        borderWidth    : 2,
      }],
    },
    options: baseChartOptions({
      xScale: { ticks: { autoSkip: true, maxTicksLimit: 8 } },
    }),
  });
}

/** ── Chart Statistik: Suhu vs kelembapan ── */
function initWeatherComparisonChart() {
  const top10  = STATE.weatherData.slice(0, 10);
  const labels = top10.map(w => w.city.substring(0, 8));

  createChart('chart-weather-comparison', {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label          : 'Suhu (°C)',
          data           : top10.map(w => w.temp),
          backgroundColor: 'rgba(239,68,68,0.65)',
          borderRadius   : 5, borderSkipped: false,
        },
        {
          label          : 'Kelembapan (%)',
          data           : top10.map(w => w.hum),
          backgroundColor: 'rgba(56,189,248,0.55)',
          borderRadius   : 5, borderSkipped: false,
        },
      ],
    },
    options: baseChartOptions({
      legend: true,
      xScale: { ticks: { maxRotation: 45, autoSkip: false, font: { size: 10 } } },
    }),
  });
}

/**
 * initARIMAChart — Chart frekuensi gempa bulanan historis + forecast
 * Data dari STATE.aiPrediction (hasil /api/prediction backend).
 * Menampilkan 12 bulan terakhir historis + 3 bulan forecast Moving Average.
 */
function initARIMAChart() {
  const pred = STATE.aiPrediction;

  // Ambil 12 bulan terakhir historis dari backend
  const monthly    = (pred?.monthly_data || []).slice(-12);
  const forecasts  = pred?.forecast_periods || [];

  // Label historis (format "Yyy-MM") + label forecast
  const histLabels = monthly.map(m => (m.date_str || '').substring(0, 7));
  const foreLabels = forecasts.map(f => (f.period || '').substring(0, 7));
  const allLabels  = [...histLabels, ...foreLabels];

  // Data historis: jumlah gempa per bulan + moving average
  const histCount  = monthly.map(m => Number(m.count)       || 0);
  const histMA     = monthly.map(m => Number(m.ma3_count)    || 0);

  // Data forecast: pred_count dari backend
  const foreCount  = forecasts.map(f => Number(f.pred_count) || 0);

  // Padding agar dataset sama panjang
  const histPad    = Array(foreLabels.length).fill(null);
  const forePad    = Array(histLabels.length).fill(null);

  // Sambung titik terakhir historis ke titik pertama forecast (tidak putus)
  const foreWithJoin = [histCount[histCount.length - 1], ...foreCount];
  const forePadJoin  = Array(histLabels.length - 1).fill(null);

  createChart('chart-arima-forecast', {
    type: 'line',
    data: {
      labels: allLabels,
      datasets: [
        {
          label          : 'Historis (Jumlah/Bulan)',
          data           : [...histCount, ...histPad],
          borderColor    : '#38BDF8',
          backgroundColor: 'rgba(56,189,248,0.07)',
          tension        : 0.4, fill: true,
          pointRadius    : 3, borderWidth: 2,
        },
        {
          label          : 'Moving Avg-3 (Historis)',
          data           : [...histMA, ...histPad],
          borderColor    : '#10B981',
          backgroundColor: 'transparent',
          tension        : 0.4, fill: false,
          pointRadius    : 0, borderWidth: 1.5,
          borderDash     : [3, 3],
        },
        {
          label          : 'Forecast (Moving Average)',
          data           : [...forePadJoin, ...foreWithJoin],
          borderColor    : '#F59E0B',
          backgroundColor: 'rgba(245,158,11,0.06)',
          tension        : 0.4, fill: true,
          borderDash     : [5, 4],
          pointRadius    : 5, borderWidth: 2,
        },
      ],
    },
    options: baseChartOptions({ legend: true }),
  });
}

/**
 * initWeatherForecastChart — Chart rata-rata magnitudo bulanan + MA forecast
 * Menggunakan avg_mag historis dan ma3_avg_mag dari /api/prediction backend.
 * Bukan lagi data suhu hardcoded.
 */
function initWeatherForecastChart() {
  const pred     = STATE.aiPrediction;
  const monthly  = (pred?.monthly_data || []).slice(-10);
  const forecasts= pred?.forecast_periods || [];

  const histLabels = monthly.map(m => (m.date_str || '').substring(0, 7));
  const foreLabels = forecasts.map(f => (f.period  || '').substring(0, 7));
  const allLabels  = [...histLabels, ...foreLabels];

  const histAvgMag = monthly.map(m => Number(m.avg_mag)       || 0);
  const histMA     = monthly.map(m => Number(m.ma3_avg_mag)   || 0);
  const foreMag    = forecasts.map(f => Number(f.pred_avg_mag)|| 0);

  const histPad    = Array(foreLabels.length).fill(null);
  const foreJoin   = [histAvgMag[histAvgMag.length - 1], ...foreMag];
  const forePad    = Array(histLabels.length - 1).fill(null);

  createChart('chart-weather-forecast', {
    type: 'line',
    data: {
      labels: allLabels,
      datasets: [
        {
          label          : 'Rata-rata Magnitudo (Historis)',
          data           : [...histAvgMag, ...histPad],
          borderColor    : '#10B981',
          backgroundColor: 'rgba(16,185,129,0.08)',
          tension        : 0.4, fill: true, pointRadius: 3, borderWidth: 2,
        },
        {
          label          : 'Moving Avg-3 Magnitudo',
          data           : [...histMA, ...histPad],
          borderColor    : '#38BDF8',
          borderDash     : [3, 3],
          tension        : 0.4, pointRadius: 0, borderWidth: 1.5,
          backgroundColor: 'transparent', fill: false,
        },
        {
          label          : 'Forecast Magnitudo (MA-3)',
          data           : [...forePad, ...foreJoin],
          borderColor    : '#7C3AED',
          borderDash     : [5, 4],
          tension        : 0.4, pointRadius: 5, borderWidth: 2,
          backgroundColor: 'rgba(124,58,237,0.06)', fill: true,
        },
      ],
    },
    options: baseChartOptions({ legend: true }),
  });
}

/**
 * initAnomalyScatterChart — scatter plot Kedalaman vs Magnitudo
 * dari data anomali backend (Isolation Forest).
 * Normal: data bersih | Anomali: hasil deteksi model
 */
function initAnomalyScatterChart() {
  const anomData = STATE.aiAnomaly;
  const allRows  = anomData?.data || [];

  // Pisah antara anomali dan normal berdasarkan field anomaly_combined
  const anomalies = allRows
    .filter(r => Number(r.anomaly_combined) === 1)
    .map(r => ({ x: Number(r.depth_km) || 0, y: Number(r.magnitude) || 0 }));

  const normals = allRows
    .filter(r => Number(r.anomaly_combined) === 0)
    .slice(0, 80)  // batasi 80 titik agar chart tidak berat
    .map(r => ({ x: Number(r.depth_km) || 0, y: Number(r.magnitude) || 0 }));

  // Fallback jika data kosong
  const normalData  = normals.length  > 0 ? normals   : [{ x: 50, y: 3.5 }];
  const anomalyData = anomalies.length > 0 ? anomalies : [];

  createChart('chart-anomaly-scatter', {
    type: 'scatter',
    data: {
      datasets: [
        {
          label          : `Normal (${normalData.length} titik)`,
          data           : normalData,
          backgroundColor: 'rgba(56,189,248,0.55)',
          pointRadius    : 4,
        },
        {
          label          : `Anomali Isolation Forest (${anomalyData.length} titik)`,
          data           : anomalyData,
          backgroundColor: 'rgba(239,68,68,0.85)',
          pointRadius    : 8,
          pointStyle     : 'triangle',
        },
      ],
    },
    options: baseChartOptions({
      legend: true,
      xScale: { title: { display: true, text: 'Kedalaman (km)', color: '#94A3B8' } },
      yScale: { title: { display: true, text: 'Magnitudo',      color: '#94A3B8' } },
    }),
  });
}

/**
 * initZScoreChart — bar chart anomaly_score dari Isolation Forest
 * Menggunakan anomaly_score (semakin negatif = semakin anomali)
 * dari data /api/anomaly backend. Bukan Z-score manual lagi.
 */
function initZScoreChart() {
  const anomData  = STATE.aiAnomaly;
  const allRows   = anomData?.data || [];

  // Ambil top 20 record (anomali di atas, normal di bawah)
  const sorted    = [...allRows].sort((a, b) => Number(a.anomaly_score) - Number(b.anomaly_score));
  const top20     = sorted.slice(0, 20);

  const labels    = top20.map((r, i) => `#${i + 1} M${Number(r.magnitude).toFixed(1)}`);
  const scores    = top20.map(r => Number(r.anomaly_score || 0));
  const isAnom    = top20.map(r => Number(r.anomaly_combined) === 1);

  const colors = scores.map((s, i) =>
    isAnom[i]   ? 'rgba(239,68,68,0.82)'  :
    s < -0.10   ? 'rgba(245,158,11,0.70)' : 'rgba(56,189,248,0.55)'
  );

  // Fallback jika data kosong
  const finalLabels = labels.length  > 0 ? labels  : ['Tidak ada data'];
  const finalScores = scores.length  > 0 ? scores  : [0];
  const finalColors = colors.length  > 0 ? colors  : ['rgba(56,189,248,0.55)'];

  createChart('chart-zscore', {
    type: 'bar',
    data: {
      labels: finalLabels,
      datasets: [{
        label          : 'Anomaly Score (Isolation Forest) — lebih negatif = lebih anomali',
        data           : finalScores,
        backgroundColor: finalColors,
        borderRadius   : 5,
        borderSkipped  : false,
      }],
    },
    options: baseChartOptions({
      yScale: { suggestedMin: -0.5, suggestedMax: 0.1 },
    }),
  });
}

/** Inisialisasi semua chart untuk halaman statistik */
function initStatCharts() {
  if (STATE.chartsInited.has('_stat_all')) return;
  STATE.chartsInited.add('_stat_all');
  initMagDistChart();
  initRegionChart();
  init30DayChart();
  initWeatherComparisonChart();
  initHeatmap();
}

/* ════════════════════════════════════════════════════════════
   21. HEATMAP 24H
   ════════════════════════════════════════════════════════════ */
function initHeatmap() {
  const grid = $('#heatmap-grid');
  if (!grid || grid.children.length > 0) return;

  // 24 kolom (jam) × 7 baris (hari) = 168 sel
  const cells = Array.from({ length: 24 * 7 }, () => {
    const r = Math.random();
    if (r > 0.96) return 5;
    if (r > 0.88) return 4;
    if (r > 0.73) return 3;
    if (r > 0.52) return 2;
    if (r > 0.30) return 1;
    return 0;
  });

  grid.innerHTML = cells.map(v => `
    <div
      class="heatmap-cell"
      data-v="${v}"
      title="${v === 0 ? 'Tidak ada gempa' : v + ' gempa'}"
    ></div>
  `).join('');
}

/* ════════════════════════════════════════════════════════════
   22. PREDIKSI AI PAGE
   ════════════════════════════════════════════════════════════ */
/**
 * initPrediksiPage — fetch /api/prediction lalu render semua komponen
 * Menggunakan data Moving Average 76 bulan historis dari backend AI/ML.
 * Tidak ada data hardcoded di sini.
 */
async function initPrediksiPage() {
  if (STATE.chartsInited.has('_prediksi')) return;
  STATE.chartsInited.add('_prediksi');

  // Tampilkan loading state
  const container = $('#ai-prediction-results');
  if (container) container.innerHTML = '<p style="padding:24px;color:var(--text-dim);text-align:center">⏳ Memuat data prediksi dari model AI/ML...</p>';

  try {
    const res  = await fetch(`${CONFIG.BACKEND_BASE}/prediction`, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.message || 'Backend error');

    // Simpan ke STATE agar bisa dipakai oleh fungsi lain
    STATE.aiPrediction = json.data;

    initARIMAChart();
    initWeatherForecastChart();
    renderPredictionCards();

  } catch (err) {
    console.error('[Prediksi] Fetch gagal:', err.message);
    if (container) container.innerHTML = `
      <div style="padding:32px;text-align:center;color:var(--accent-red,#EF4444)">
        <div style="font-size:2rem;margin-bottom:8px">⚠️</div>
        <div style="font-weight:600">Data prediksi tidak dapat dimuat</div>
        <div style="font-size:0.82rem;color:var(--text-dim);margin-top:6px">
          Pastikan backend berjalan di <code>http://localhost:5000</code><br>
          <small>Error: ${err.message}</small>
        </div>
        <button onclick="STATE.chartsInited.delete('_prediksi'); initPrediksiPage();"
          style="margin-top:14px;padding:7px 18px;background:rgba(56,189,248,.12);
          border:1px solid rgba(56,189,248,.35);color:#38BDF8;border-radius:8px;cursor:pointer">
          🔄 Coba Lagi
        </button>
      </div>`;
  }
}

/**
 * renderPredictionCards — tampilkan kartu hasil AI/ML dari backend
 * Sumber data: STATE.aiPrediction (/api/prediction) dan
 *              STATE.aiAnomaly   (/api/anomaly)
 * TIDAK ADA kalkulasi manual atau data BMKG realtime di sini.
 */
function renderPredictionCards() {
  const container = $('#ai-prediction-results');
  if (!container) return;

  const pred     = STATE.aiPrediction;
  const anomData = STATE.aiAnomaly;

  if (!pred) {
    container.innerHTML = '<p style="padding:16px;color:var(--text-dim)">Data prediksi belum tersedia.</p>';
    return;
  }

  // Ambil forecast periode berikutnya dari backend
  const forecasts   = pred.forecast_periods || [];
  const nextForecast= forecasts[0] || null;
  const predMag     = nextForecast ? Number(nextForecast.pred_avg_mag).toFixed(2) : '--';
  const predCount   = nextForecast ? Math.round(nextForecast.pred_count)          : '--';
  const forecastPeriod = nextForecast ? nextForecast.period : '--';

  // Statistik historis dari monthly_data
  const monthly     = pred.monthly_data || [];
  const lastMonth   = monthly[monthly.length - 1] || {};
  const avgRisk     = lastMonth.avg_risk ? Number(lastMonth.avg_risk).toFixed(1) : '--';
  const maxMagHist  = monthly.length
    ? Math.max(...monthly.map(m => Number(m.max_mag) || 0)).toFixed(1)
    : '--';

  // Data anomali dari STATE.aiAnomaly
  const totalAnom   = anomData?.summary?.total_anomalies ?? '--';
  const anomRate    = anomData?.summary?.anomaly_rate_pct ?? '--';
  const anomMethod  = anomData?.method || 'Isolation Forest + Z-Score';

  // Data historis keseluruhan
  const totalMonths = monthly.length;
  const totalEvents = monthly.reduce((s, m) => s + (Number(m.count) || 0), 0);

  // Badge logic
  const magBadge  = Number(predMag) >= 5.0
    ? { text: 'WASPADA', cls: 'warning' }
    : { text: 'NORMAL',  cls: 'normal'  };
  const anomBadge = (typeof totalAnom === 'number' && totalAnom > 0)
    ? { text: 'TERDETEKSI', cls: 'warning' }
    : { text: 'BERSIH',     cls: 'normal'  };

  const cards = [
    {
      label: `Prediksi Rata-rata Magnitudo (${forecastPeriod})`,
      value: `M ${predMag}`,
      desc : `Forecast bulan berikutnya menggunakan 3-Month Moving Average dari ${totalMonths} bulan historis (${totalEvents} event).`,
      badge: magBadge,
    },
    {
      label: 'Prediksi Frekuensi Gempa (Bulan Berikutnya)',
      value: `${predCount} Event`,
      desc : `Estimasi jumlah gempa berdasarkan tren MA-3. Rata-rata historis: ${lastMonth.count || '--'} event/bulan.`,
      badge: { text: 'FORECAST', cls: 'info' },
    },
    {
      label: `Anomali Seismik (${anomMethod})`,
      value: `${totalAnom} Anomali`,
      desc : `${anomRate}% dari 1.000 record historis terdeteksi anomali. Max magnitudo historis: M ${maxMagHist}.`,
      badge: anomBadge,
    },
    {
      label: 'Rata-rata Risk Score (Bulan Terakhir)',
      value: `${avgRisk} / 100`,
      desc : `Risk score dihitung dari magnitudo, kedalaman, dan potensi tsunami. Skala 0–100.`,
      badge: Number(avgRisk) >= 50
        ? { text: 'TINGGI', cls: 'warning' }
        : { text: 'RENDAH', cls: 'normal'  },
    },
  ];

  container.innerHTML = cards.map(c => `
    <div class="prediction-card">
      <div class="prediction-card__label">${c.label}</div>
      <div class="prediction-card__value">${c.value}</div>
      <div class="prediction-card__desc">${c.desc}</div>
      <span class="prediction-card__badge prediction-card__badge--${c.badge.cls}">
        ● ${c.badge.text}
      </span>
    </div>
  `).join('');
}

/* ════════════════════════════════════════════════════════════
   23. ANOMALI PAGE
   ════════════════════════════════════════════════════════════ */
/**
 * initAnomaliPage — fetch /api/anomaly dari backend lalu render chart + list
 * Data dari Isolation Forest + Z-Score yang sudah dijalankan di training.py.
 */
async function initAnomaliPage() {
  if (STATE.chartsInited.has('_anomali')) return;
  STATE.chartsInited.add('_anomali');

  const listEl = $('#anomaly-list');
  if (listEl) listEl.innerHTML = '<p style="padding:24px;color:var(--text-dim);text-align:center">⏳ Memuat data anomali dari model AI/ML...</p>';

  try {
    const res  = await fetch(`${CONFIG.BACKEND_BASE}/anomaly`, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.message || 'Backend error');

    // Simpan ke STATE
    STATE.aiAnomaly = json;

    initAnomalyScatterChart();
    initZScoreChart();
    renderAnomalyList();

  } catch (err) {
    console.error('[Anomali] Fetch gagal:', err.message);
    if (listEl) listEl.innerHTML = `
      <div style="padding:32px;text-align:center;color:var(--accent-red,#EF4444)">
        <div style="font-size:2rem;margin-bottom:8px">⚠️</div>
        <div style="font-weight:600">Data anomali tidak dapat dimuat</div>
        <div style="font-size:0.82rem;color:var(--text-dim);margin-top:6px">
          Pastikan backend berjalan di <code>http://localhost:5000</code><br>
          <small>Error: ${err.message}</small>
        </div>
        <button onclick="STATE.chartsInited.delete('_anomali'); initAnomaliPage();"
          style="margin-top:14px;padding:7px 18px;background:rgba(239,68,68,.12);
          border:1px solid rgba(239,68,68,.35);color:#FCA5A5;border-radius:8px;cursor:pointer">
          🔄 Coba Lagi
        </button>
      </div>`;
  }
}

/**
 * renderAnomalyList — daftar event anomali dari backend /api/anomaly
 * Data dari Isolation Forest (contamination=5%) + Z-Score (|z|>2.5).
 * TIDAK ada kalkulasi Z-score manual di browser.
 */
function renderAnomalyList() {
  const container = $('#anomaly-list');
  if (!container) return;

  const anomData = STATE.aiAnomaly;
  if (!anomData) {
    container.innerHTML = '<p style="padding:16px;color:var(--text-dim)">Data anomali belum dimuat.</p>';
    return;
  }

  const summary  = anomData.summary || {};
  const allRows  = anomData.data    || [];

  // Tampilkan hanya event yang terdeteksi anomali
  const anomalies = allRows.filter(r => Number(r.anomaly_combined) === 1);
  const normals   = allRows.filter(r => Number(r.anomaly_combined) === 0).slice(0, 5);
  const items     = [...anomalies, ...normals]; // anomali dulu

  if (items.length === 0) {
    container.innerHTML = '<p style="padding:16px;color:var(--text-dim)">Tidak ada data anomali tersedia.</p>';
    return;
  }

  // Header ringkasan
  const headerHTML = `
    <div style="padding:14px 16px;background:rgba(239,68,68,.08);border-radius:10px;
      margin-bottom:14px;border:1px solid rgba(239,68,68,.2)">
      <div style="font-weight:700;color:#FCA5A5;margin-bottom:4px">
        ⚠️ Hasil Deteksi Anomali — ${anomData.method || 'Isolation Forest + Z-Score'}
      </div>
      <div style="font-size:0.82rem;color:var(--text-dim)">
        Total anomali terdeteksi: <strong style="color:#F87171">${summary.total_anomalies ?? '--'}</strong>
        dari 1.000 record historis
        (${summary.anomaly_rate_pct ?? '--'}% anomaly rate)
      </div>
    </div>`;

  const rowsHTML = items.map(r => {
    const isAnom  = Number(r.anomaly_combined) === 1;
    const mag     = Number(r.magnitude   || 0).toFixed(1);
    const depth   = Number(r.depth_km    || 0).toFixed(1);
    const risk    = Number(r.risk_score  || 0).toFixed(0);
    const score   = Number(r.anomaly_score || 0).toFixed(4);
    const zone    = r.zone    || 'Tidak diketahui';
    const dt      = (r.datetime || '--').substring(0, 16);
    const isIF    = Number(r.anomaly_if)     === 1;
    const isZS    = Number(r.anomaly_zscore) === 1;
    const reason  = isAnom
      ? (isIF && isZS ? 'Isolation Forest + Z-Score'
         : isIF       ? 'Isolation Forest'
                      : 'Z-Score Threshold')
      : 'Normal';

    return `
      <div class="anomaly-item ${isAnom ? 'anomaly-item--flagged' : ''}">
        <div class="anomaly-item__icon">${isAnom ? '🔴' : '🟢'}</div>
        <div style="flex:1">
          <div class="anomaly-item__title">
            M${mag} — ${zone.substring(0, 50)}
          </div>
          <div class="anomaly-item__desc">
            ${dt} WIB · Kedalaman ${depth} km · Risk Score: ${risk}/100
          </div>
          <div class="anomaly-item__score">
            IF Score: ${score}
            &nbsp;|&nbsp;
            Metode: <span style="color:${isAnom ? '#FCA5A5' : '#6EE7B7'}">${reason}</span>
          </div>
        </div>
        <span class="prediction-card__badge prediction-card__badge--${isAnom ? 'danger' : 'normal'}"
          style="align-self:flex-start;margin-top:2px">
          ${isAnom ? '⚠ ANOMALI' : '✓ NORMAL'}
        </span>
      </div>`;
  }).join('');

  container.innerHTML = headerHTML + rowsHTML;
}

/* ════════════════════════════════════════════════════════════
   24. AI ASSISTANT
   ════════════════════════════════════════════════════════════ */
function toggleAIPanel() {
  const panel = $('#ai-panel');
  if (!panel) return;
  STATE.aiPanelOpen = !STATE.aiPanelOpen;
  panel.classList.toggle('open', STATE.aiPanelOpen);
}

/** Kirim pesan ke AI dan tampilkan balasan */
async function askAI(questionText) {
  const inputEl = $('#ai-input');
  const question = questionText || (inputEl ? inputEl.value.trim() : '');
  if (!question) return;

  if (inputEl) inputEl.value = '';

  // Buka panel jika belum terbuka
  const panel = $('#ai-panel');
  if (panel && !STATE.aiPanelOpen) {
    STATE.aiPanelOpen = true;
    panel.classList.add('open');
  }

  const messagesEl = $('#ai-messages');
  if (!messagesEl) return;

  // Tampilkan pesan user
  messagesEl.innerHTML += `
    <div class="ai-msg ai-msg--user">
      <div class="msg-avatar">AL</div>
      <div class="msg-bubble">${question.replace(/</g, '&lt;')}</div>
    </div>
  `;

  // Tampilkan typing indicator
  const typingId = `typing-${Date.now()}`;
  messagesEl.innerHTML += `
    <div class="ai-msg ai-msg--bot" id="${typingId}">
      <div class="msg-avatar"><i class="fa-solid fa-brain" style="font-size:11px"></i></div>
      <div class="msg-bubble">
        <div class="typing-indicator">
          <div class="typing-dot"></div>
          <div class="typing-dot"></div>
          <div class="typing-dot"></div>
        </div>
      </div>
    </div>
  `;
  messagesEl.scrollTop = messagesEl.scrollHeight;

  // Bangun konteks dari data live
  const latestQ      = STATE.earthquakes[0] || {};
  const tsunamiCount = STATE.earthquakes.filter(hasTsunami).length;
  const avgTemp      = STATE.weatherData.length
    ? Math.round(STATE.weatherData.reduce((s, w) => s + w.temp, 0) / STATE.weatherData.length)
    : '--';

  const systemPrompt = `Kamu adalah AI Assistant resmi BMKG Command Center Indonesia.
Jawab dalam bahasa Indonesia yang informatif, akurat, dan profesional.
Gunakan emoji secukupnya. Berikan jawaban yang jelas dan to-the-point.

DATA REALTIME SAAT INI:
- Gempa terbaru: M${latestQ.Magnitude || 'N/A'} di ${latestQ.Wilayah || 'N/A'}, kedalaman ${latestQ.Kedalaman || 'N/A'}, waktu: ${latestQ.Waktu || 'N/A'}
- Total gempa terdeteksi: ${STATE.earthquakes.length}
- Potensi tsunami: ${tsunamiCount > 0 ? 'ADA (' + tsunamiCount + ' gempa)' : 'TIDAK ADA — AMAN'}
- Suhu rata-rata Sumatera Utara: ${avgTemp}°C
- Kota Medan: ${STATE.weatherData[0]?.temp || '--'}°C, ${STATE.weatherData[0]?.cond || '--'}`;

  let reply = '';

  // Coba Anthropic API
  try {
    if (CONFIG.ANTHROPIC_API_KEY) {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method : 'POST',
        headers: {
          'Content-Type'      : 'application/json',
          'x-api-key'         : CONFIG.ANTHROPIC_API_KEY,
          'anthropic-version' : '2023-06-01',
        },
        body: JSON.stringify({
          model      : 'claude-sonnet-4-20250514',
          max_tokens : 1024,
          system     : systemPrompt,
          messages   : [{ role: 'user', content: question }],
        }),
      });
      const data = await res.json();
      reply = data?.content?.[0]?.text || '';
    }

    // Coba backend proxy jika tidak ada key langsung
    if (!reply) {
      const res = await fetch(`${CONFIG.BACKEND_BASE}/ai-chat`, {
        method : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body   : JSON.stringify({ question, context: systemPrompt }),
        signal : AbortSignal.timeout(15_000),
      });
      if (res.ok) {
        const data = await res.json();
        reply = data?.reply || '';
      }
    }
  } catch (_) { /* API tidak tersedia, gunakan fallback */ }

  // Fallback lokal berdasarkan kata kunci
  if (!reply) {
    reply = generateLocalAIReply(question.toLowerCase(), latestQ, tsunamiCount, avgTemp);
  }

  // Ganti typing indicator dengan jawaban
  const typingEl = $(`#${typingId}`);
  if (typingEl) {
    typingEl.querySelector('.msg-bubble').textContent = reply;
  }
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

/** Fallback AI lokal berbasis kata kunci */
function generateLocalAIReply(q, latestQ, tsunamiCount, avgTemp) {
  if (q.includes('gempa') || q.includes('seism') || q.includes('terbaru')) {
    return `🌍 Gempa terbaru yang terdeteksi: **M${latestQ.Magnitude || 'N/A'}** di ${latestQ.Wilayah || 'N/A'}.\n\n📍 Kedalaman: ${latestQ.Kedalaman || 'N/A'}\n⏱ Waktu: ${latestQ.Waktu || 'N/A'}\n\n${parseFloat(latestQ.Magnitude) >= 5 ? '⚠️ Magnitudo di atas 5.0. Harap waspada dan jauhi bangunan tidak stabil.' : '✅ Intensitas tergolong rendah-sedang. Tetap pantau informasi resmi BMKG.'}`;
  }
  if (q.includes('tsunami')) {
    return tsunamiCount > 0
      ? `⚠️ **STATUS: WASPADA TSUNAMI**\n\nTerdeteksi ${tsunamiCount} gempa dengan potensi tsunami dari data terkini.\n\n🚨 Langkah yang harus dilakukan:\n1. Segera menjauh dari pesisir pantai\n2. Evakuasi ke dataran tinggi min. 30m dpl\n3. Hubungi BNPB: 117\n4. Pantau info resmi BMKG secara berkala`
      : `✅ **STATUS: AMAN**\n\nTidak ada potensi tsunami yang terdeteksi dari semua gempa terkini di perairan Indonesia.\n\nAktivitas di wilayah pesisir dapat dilakukan dengan normal. Tetap pantau info BMKG.`;
  }
  if (q.includes('cuaca') || q.includes('hujan') || q.includes('suhu') || q.includes('temp')) {
    return `🌤 **Cuaca Sumatera Utara Saat Ini**\n\nSuhu rata-rata: **${avgTemp}°C**\n🏙 Kota Medan: ${STATE.weatherData[0]?.temp || '--'}°C — ${STATE.weatherData[0]?.cond || '--'}\n💧 Kelembapan rata-rata: ~${Math.round(STATE.weatherData.reduce((s, w) => s + w.hum, 0) / (STATE.weatherData.length || 1))}%\n\nCondisi cuaca bervariasi antar wilayah. Cek tab Monitoring Cuaca untuk info 33 Kab/Kota.`;
  }
  if (q.includes('tips') || q.includes('aman') || q.includes('selamat') || q.includes('evakuasi')) {
    return `🛡️ **Tips Keselamatan Bencana**\n\n**Sebelum Gempa:**\n• Kenali jalur evakuasi terdekat\n• Siapkan tas siaga bencana\n• Ikuti latihan evakuasi\n\n**Saat Gempa:**\n• Duck, Cover, Hold\n• Jauhi jendela dan benda berat\n• Jangan panik dan berlari keluar tiba-tiba\n\n**Setelah Gempa:**\n• Periksa kondisi bangunan\n• Waspada aftershock\n• Ikuti info resmi BMKG dan BPBD\n\n📞 **Kontak Darurat:** BNPB 117 | Basarnas 115`;
  }
  if (q.includes('anomali') || q.includes('prediksi') || q.includes('forecast')) {
    return `🤖 **Analisis AI Model**\n\nModel Isolation Forest mendeteksi anomali pada gempa dengan Z-score tinggi atau kedalaman sangat dangkal (<10km) yang bermagnitudo besar.\n\nMoving Average 7 hari menunjukkan tren aktivitas ${STATE.earthquakes.length > 8 ? 'di atas normal' : 'normal'}.\n\nLihat halaman **Statistik AI** dan **Prediksi AI** untuk visualisasi lengkap.`;
  }
  return `Terima kasih telah bertanya! 🌏\n\nSebagai AI Assistant BMKG Command Center, saya dapat membantu analisis:\n• 🔴 Gempa realtime Indonesia\n• 🌊 Status dan potensi tsunami\n• 🌤 Cuaca 33 Kab/Kota Sumatera Utara\n• 🤖 Prediksi & deteksi anomali AI\n• 🛡️ Tips keselamatan bencana\n\nSilakan tanyakan salah satu topik di atas!`;
}

// Event listeners AI
$('#ai-toggle-btn')?.addEventListener('click', toggleAIPanel);
$('#ai-close-btn')?.addEventListener('click',  toggleAIPanel);
$('#nav-ai-btn')?.addEventListener('click',    toggleAIPanel);

$('#ai-send-btn')?.addEventListener('click', () => askAI());

$('#ai-input')?.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    askAI();
  }
});

// Tombol saran cepat
$$('.ai-suggest-btn').forEach(btn => {
  btn.addEventListener('click', () => askAI(btn.dataset.query));
});

// Expose untuk onclick
window.askAI = askAI;
window.fetchWeatherFromBackend = fetchWeatherFromBackend;

/* ════════════════════════════════════════════════════════════
   25. AUTO REFRESH & COUNTDOWN
   ════════════════════════════════════════════════════════════ */
function startAutoRefresh() {
  // Countdown di sidebar
  STATE.countdownValue = 30;
  clearInterval(STATE.countdownTimer);
  STATE.countdownTimer = setInterval(() => {
    STATE.countdownValue--;
    setText($('#sidebar-refresh-countdown'), STATE.countdownValue);
    if (STATE.countdownValue <= 0) {
      STATE.countdownValue = 30;
    }
  }, 1000);

  // Refresh utama setiap REFRESH_INTERVAL
  clearInterval(STATE.refreshTimer);
  STATE.refreshTimer = setInterval(async () => {
    if (!STATE.settings.autoRefresh) return;

    // Fetch gempa selalu (endpoint cepat)
    await fetchEarthquakes();

    // Fetch cuaca dari backend hanya jika sedang di halaman cuaca
    // (untuk hemat request — backend sudah cache 10 menit)
    if (STATE.currentPage === 'cuaca') {
      await fetchWeatherFromBackend();
    }

    updateStatsCards();
  }, CONFIG.REFRESH_INTERVAL);
}

/* ════════════════════════════════════════════════════════════
   26. SETTINGS — Baca dan terapkan preferensi
   ════════════════════════════════════════════════════════════ */
function initSettings() {
  const bindings = [
    ['setting-auto-refresh', 'autoRefresh'],
    ['setting-sound',        'sound'],
    ['setting-popup',        'popup'],
    ['setting-particles',    'particles'],
    ['setting-ai-engine',    'aiEngine'],
  ];

  bindings.forEach(([id, key]) => {
    const el = $(`#${id}`);
    if (!el) return;
    el.checked = STATE.settings[key];
    el.addEventListener('change', () => {
      STATE.settings[key] = el.checked;
      if (key === 'particles') {
        $('#particles-canvas').style.display = el.checked ? 'block' : 'none';
      }
      if (key === 'autoRefresh') {
        el.checked ? startAutoRefresh() : clearInterval(STATE.refreshTimer);
      }
    });
  });
}

/* ════════════════════════════════════════════════════════════
   27. REFRESH BUTTON HANDLERS
   ════════════════════════════════════════════════════════════ */
$('#refresh-quakes-btn')?.addEventListener('click', fetchEarthquakes);
$('#refresh-all-quakes-btn')?.addEventListener('click', fetchEarthquakes);

/* ════════════════════════════════════════════════════════════
   28. INITIALIZATION — Jalankan saat DOM siap
   ════════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', async () => {
  console.log(`[BMKG Dashboard] v${CONFIG.VERSION} — Initializing...`);

  // 1. Inisialisasi settings
  initSettings();

  // 2. Fetch data cuaca realtime dari backend BMKG
  initWeatherData(); // async di dalam, tidak blocking init

  // 3. Fetch data gempa dari BMKG
  await fetchEarthquakes();

  // 4. Inisialisasi peta dashboard (setelah DOM ready)
  setTimeout(() => initMap('map-dashboard', 'dashboard'), 100);

  // 5. Inisialisasi chart mingguan dan tsunami history
  setTimeout(() => {
    initWeeklyChart();
    initTsunamiHistoryChart();
  }, 200);

  // 6. Start auto-refresh
  startAutoRefresh();

  // 7. Notifikasi sambutan
  setTimeout(() => {
    showNotif(
      '🛰️ BMKG Command Center Aktif',
      'Sistem monitoring realtime berjalan. Data diperbarui setiap 30 detik.',
      'success'
    );
  }, 1200);

  console.log('[BMKG Dashboard] Initialization complete ✓');
});