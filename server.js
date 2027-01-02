/**
 * FILE: server.js
 * GeoSense AI — BMKG Realtime Backend v2.0
 *
 * Perbaikan utama dari v1:
 * 1. WEATHER: Pilih forecast paling mendekati waktu WIB saat ini (bukan index [0])
 * 2. TIMEZONE: Semua kalkulasi waktu menggunakan WIB (UTC+7) yang benar
 * 3. PARSING: Normalisasi field BMKG (weather code, temperature, humidity, dll)
 * 4. CACHE: TTL pintar, tidak simpan data buruk, ada expiry per-entry
 * 5. ERROR: Retry otomatis, timeout, invalid JSON, empty response, CORS
 * 6. AI: Field mapping benar (Magnitude bukan magnitude)
 * 7. RATE LIMIT: Concurrency terkontrol agar tidak diblokir BMKG
 * 8. ENDPOINT BARU: /api/tsunami/status, /api/weather/region/:adm4, /api/cache/*
 * 9. MEMORY: Cache dibersihkan, tidak ada accumulation
 */

'use strict';

const express      = require('express');
const cors         = require('cors');
const axios        = require('axios');
const sumutRegions = require('./sumut-regions');

const app  = express();
const PORT = process.env.PORT || 5000;

// ═══════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════
const WEATHER_CACHE_TTL    = 10 * 60 * 1000;  // 10 menit
const EARTHQUAKE_CACHE_TTL =  2 * 60 * 1000;  //  2 menit
const REQUEST_TIMEOUT      = 15_000;           // 15 detik per request
const REQUEST_DELAY_MS     = 600;              // jeda antar batch (hindari rate-limit)
const MAX_RETRY            = 2;
const CONCURRENCY_LIMIT    = 4;                // max request paralel ke BMKG

const BMKG = {
  AUTOGEMPA      : 'https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json',
  GEMPATERKINI   : 'https://data.bmkg.go.id/DataMKG/TEWS/gempaterkini.json',
  GEMPADIRASAKAN : 'https://data.bmkg.go.id/DataMKG/TEWS/gempadirasakan.json',
  WEATHER        : 'https://api.bmkg.go.id/publik/prakiraan-cuaca',
};

// ═══════════════════════════════════════════
// MIDDLEWARE
// ═══════════════════════════════════════════
app.use(cors({ origin: '*', methods: ['GET'], allowedHeaders: ['Content-Type'] }));
app.use(express.json());

// ═══════════════════════════════════════════
// IN-MEMORY CACHE
// ═══════════════════════════════════════════
const cache = {
  weather    : { data: null, timestamp: 0 },
  earthquake : { data: null, timestamp: 0 },
};

function isCacheValid(key, ttl) {
  return cache[key].data !== null && (Date.now() - cache[key].timestamp) < ttl;
}

function setCache(key, data) {
  cache[key] = { data, timestamp: Date.now() };
}

// ═══════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

/** ISO 8601 untuk saat aktual dengan offset WIB (UTC+7), bukan UTC palsu. */
function nowWibIso() {
  // Pergeseran hanya untuk memformat jam lokal. Offset eksplisit mengembalikan
  // instant yang benar saat string dibaca oleh Date.parse atau klien lain.
  return new Date(Date.now() + 7 * 3_600_000).toISOString().replace(/Z$/, '+07:00');
}

/** Parse "10 km" -> 10 */
function parseDepth(text) {
  if (!text) return 0;
  const n = parseFloat(String(text).replace(/[^0-9.]/g, ''));
  return isNaN(n) ? 0 : n;
}

/**
 * Fetch dengan retry otomatis dan timeout
 */
async function fetchWithRetry(url, retries = MAX_RETRY) {
  let lastErr;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const resp = await axios.get(url, {
        timeout: REQUEST_TIMEOUT,
        headers: {
          'User-Agent': 'GeoSenseAI/2.0 (BMKG Monitoring)',
          'Accept'    : 'application/json',
        },
        validateStatus: s => s < 500,
      });

      if (resp.status === 404) throw new Error(`404 Not Found: ${url}`);
      if (resp.status === 429) {
        await sleep(3000 * attempt);
        throw new Error('Rate limited (429)');
      }

      const data = resp.data;
      if (data === null || data === undefined) throw new Error('Empty response');
      if (typeof data === 'string') {
        try { return JSON.parse(data); } catch { throw new Error('Invalid JSON string'); }
      }
      return data;

    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        console.warn(`[BMKG] Retry ${attempt}/${retries} untuk ${url}: ${err.message}`);
        await sleep(1200 * attempt);
      }
    }
  }
  throw lastErr;
}

/**
 * Jalankan array tasks dengan batasan concurrency
 */
async function runConcurrent(tasks, limit) {
  const results = [];
  const queue   = [...tasks];
  const active  = new Set();

  while (queue.length > 0 || active.size > 0) {
    while (active.size < limit && queue.length > 0) {
      const task = queue.shift();
      const p = Promise.resolve().then(task).then(
        v => ({ ok: true,  value: v }),
        e => ({ ok: false, error: e }),
      );
      active.add(p);
      p.finally(() => active.delete(p));
      results.push(p);
    }
    if (active.size > 0) await Promise.race(active);
  }
  return Promise.all(results);
}

// ═══════════════════════════════════════════
// WEATHER: PILIH FORECAST PALING DEKAT SEKARANG
// ═══════════════════════════════════════════

/**
 * BMKG menyediakan prakiraan per 3 jam: 00,03,06,09,12,15,18,21 WIB.
 * Pilih entry dengan selisih waktu terkecil dari waktu saat ini.
 *
 * local_datetime format: "YYYY-MM-DD HH:mm:ss" (waktu WIB)
 */
function selectClosestForecast(list) {
  if (!list || list.length === 0) return null;

  const nowMs = Date.now();
  let best = null, bestDiff = Infinity;

  for (const entry of list) {
    const raw = entry.local_datetime;
    if (!raw) continue;

    // Tambahkan offset WIB (+07:00) untuk kalkulasi UTC yang benar
    const ms = Date.parse(raw.replace(' ', 'T') + '+07:00');
    if (isNaN(ms)) continue;

    const diff = Math.abs(ms - nowMs);
    if (diff < bestDiff) { bestDiff = diff; best = entry; }
  }

  return best;
}

/** Map kode cuaca BMKG (integer) ke deskripsi Indonesia */
function mapWeatherCode(code) {
  const map = {
    0: 'Cerah', 1: 'Cerah Berawan', 2: 'Cerah Berawan',
    3: 'Berawan', 4: 'Berawan Tebal', 5: 'Udara Kabur',
    10: 'Asap', 45: 'Kabut',
    60: 'Hujan Ringan', 61: 'Hujan Ringan',
    63: 'Hujan Sedang', 65: 'Hujan Lebat',
    80: 'Hujan Lokal', 95: 'Hujan Petir', 97: 'Hujan Petir',
  };
  return map[code] || (code != null ? `Cuaca ${code}` : 'Tidak Diketahui');
}

// Unlike parseFloat(value) || null, this preserves zero and rejects partial
// numbers, booleans, empty strings and non-finite values.
function finiteWeatherNumber(value) {
  if (typeof value === 'string') {
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value.trim())) {
      return null;
    }
    value = Number(value);
  }
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function parseVisibility(text) {
  // Keep the numeric component of the source text (no unit conversion).
  const match = typeof text === 'string' &&
    /^(?:[<>]=?\s*)?(\d+(?:\.\d+)?)\s*(?:km|m)?$/i.exec(text.trim());
  return match ? finiteWeatherNumber(match[1]) : null;
}

function parseWeatherEntry(entry) {
  if (!entry) return null;
  const rawCode = finiteWeatherNumber(entry.weather);
  const weatherCode = Number.isInteger(rawCode) ? rawCode : null;
  const weatherDesc = typeof entry.weather_desc === 'string' && entry.weather_desc.trim()
    ? entry.weather_desc.trim() : mapWeatherCode(weatherCode);

  return {
    localDatetime    : entry.local_datetime   || null,
    temperature      : finiteWeatherNumber(entry.t),   // °C
    humidity         : finiteWeatherNumber(entry.hu),   // %
    weatherCode      : weatherCode            ?? null,
    weatherCondition : weatherDesc,
    windSpeed        : finiteWeatherNumber(entry.ws),   // km/h
    windDirection    : entry.wd               || null,
    windDirectionDeg : finiteWeatherNumber(entry.wd_deg),
    visibility       : parseVisibility(entry.vs_text),
    cloudCover       : finiteWeatherNumber(entry.tcc),   // %
  };
}

// ═══════════════════════════════════════════
// AI: EARTHQUAKE ANALYSIS
// ═══════════════════════════════════════════
function classifyEarthquakeRisk(magnitude, depthText, potential) {
  const mag  = parseFloat(magnitude) || 0;
  const dep  = parseDepth(depthText);
  const pot  = String(potential || '').toLowerCase();
  const tsunamiRisk = pot.includes('berpotensi tsunami') && !pot.includes('tidak');

  if (tsunamiRisk)                  return 'Critical';
  if (mag >= 6.5 && dep  <= 70)    return 'Critical';
  if (mag >= 5.0 && dep  <= 100)   return 'High';
  if (mag >= 4.0)                   return 'Moderate';
  return 'Low';
}

function getRiskScore(level) {
  return { Critical: 90, High: 75, Moderate: 55, Low: 25 }[level] ?? 25;
}

function getEqRecommendation(level) {
  return {
    Critical: 'Risiko KRITIS. Pantau BMKG segera dan waspadai potensi tsunami.',
    High    : 'Risiko TINGGI. Tetap waspada dan ikuti informasi resmi BMKG/BPBD.',
    Moderate: 'Risiko SEDANG. Pantau kondisi dan hindari bangunan tidak stabil.',
    Low     : 'Kondisi gempa relatif stabil. Pantau BMKG secara berkala.',
  }[level] ?? 'Pantau informasi resmi BMKG.';
}

function transformEarthquakeData(gempa) {
  if (!gempa || !gempa.Magnitude) return null;
  const riskLevel       = classifyEarthquakeRisk(gempa.Magnitude, gempa.Kedalaman, gempa.Potensi);
  const anomalyDetected = parseFloat(gempa.Magnitude) >= 5.5 || parseDepth(gempa.Kedalaman) <= 30;

  return {
    Tanggal  : gempa.Tanggal    || null,
    Jam      : gempa.Jam        || null,
    DateTime : gempa.DateTime   || null,
    Coordinates: gempa.Coordinates || null,
    Lintang  : gempa.Lintang    || null,
    Bujur    : gempa.Bujur      || null,
    Magnitude: gempa.Magnitude  || null,
    Kedalaman: gempa.Kedalaman  || null,
    Wilayah  : gempa.Wilayah    || null,
    Potensi  : gempa.Potensi    || null,
    Dirasakan: gempa.Dirasakan  || '-',
    Shakemap : gempa.Shakemap   || null,
    ai: {
      riskLevel,
      anomalyDetected,
      riskScore     : getRiskScore(riskLevel),
      recommendation: getEqRecommendation(riskLevel),
    },
  };
}

// ═══════════════════════════════════════════
// AI: WEATHER ANALYSIS
// ═══════════════════════════════════════════
function classifyWeatherRisk(w) {
  const t   = w.temperature;
  const h   = w.humidity;
  const ws  = w.windSpeed;
  const cond = String(w.weatherCondition ?? '').toLowerCase();
  if (![t, h, ws].every(Number.isFinite) || !cond ||
      cond === 'tidak diketahui' || cond === `cuaca ${w.weatherCode}`) {
    return null;
  }

  let score = 0;
  if (t   >= 33)               score += 15;
  if (h   >= 85)               score += 20;
  if (ws  >= 20)               score += 25;
  if (cond.includes('hujan'))  score += 25;
  if (cond.includes('petir'))  score += 35;
  if (cond.includes('badai'))  score += 40;
  if (cond.includes('kabut'))  score += 10;
  if (cond.includes('asap'))   score += 15;

  if (score >= 75) return { riskLevel: 'Extreme',  riskScore: score, anomalyDetected: true  };
  if (score >= 50) return { riskLevel: 'High',     riskScore: score, anomalyDetected: true  };
  if (score >= 25) return { riskLevel: 'Moderate', riskScore: score, anomalyDetected: false };
  return               { riskLevel: 'Low',      riskScore: score, anomalyDetected: false };
}

function getWeatherRec(level) {
  return {
    Extreme : 'Risiko cuaca EKSTREM. Hindari aktivitas luar ruang dan pantau peringatan BMKG.',
    High    : 'Risiko cuaca TINGGI. Waspadai hujan deras, angin kencang, atau cuaca tidak stabil.',
    Moderate: 'Risiko cuaca SEDANG. Aktivitas luar ruang masih memungkinkan dengan kewaspadaan.',
    Low     : 'Skor simulasi rendah; bukan penilaian keselamatan. Ikuti informasi resmi BMKG.',
  }[level] ?? 'Pantau informasi cuaca BMKG.';
}

// ═══════════════════════════════════════════
// ROUTE: ROOT
// ═══════════════════════════════════════════
app.get('/', (req, res) => {
  res.json({
    project    : 'GeoSense AI',
    version    : '2.0.0',
    status     : 'Running',
    description: 'Dashboard Monitoring Bencana Realtime BMKG — Sumatera Utara & Indonesia',
    serverTime : nowWibIso(),
    endpoints  : {
      root            : 'GET /',
      latestEarthquake: 'GET /api/earthquake/latest',
      recentEarthquakes:'GET /api/earthquake/recent',
      feltEarthquakes : 'GET /api/earthquake/felt',
      disasterSummary : 'GET /api/disaster/summary',
      tsunamiStatus   : 'GET /api/tsunami/status',
      sumutRegions    : 'GET /api/weather/sumut-regions',
      sumutWeather    : 'GET /api/weather/sumut',
      weatherRegion   : 'GET /api/weather/region/:adm4',
      cacheStatus     : 'GET /api/cache/status',
      cacheFlush      : 'GET /api/cache/flush',
    },
  });
});

// ═══════════════════════════════════════════
// ROUTE: EARTHQUAKE LATEST (autogempa)
// ═══════════════════════════════════════════
app.get('/api/earthquake/latest', async (req, res) => {
  try {
    const raw   = await fetchWithRetry(BMKG.AUTOGEMPA);
    const gempa = raw?.Infogempa?.gempa;
    if (!gempa) return res.status(502).json({ success: false, message: 'Data gempa tidak tersedia dari BMKG' });

    const data = transformEarthquakeData(gempa);
    if (!data) return res.status(502).json({ success: false, message: 'Format data gempa tidak valid' });

    res.json({ success: true, source: 'BMKG', type: 'Gempa Terbaru', fetchedAt: nowWibIso(), data });
  } catch (err) {
    console.error('[earthquake/latest]', err.message);
    res.status(502).json({ success: false, message: 'Gagal mengambil data gempa terbaru', error: err.message });
  }
});

// ═══════════════════════════════════════════
// ROUTE: EARTHQUAKE RECENT (gempaterkini)
// ═══════════════════════════════════════════
app.get('/api/earthquake/recent', async (req, res) => {
  try {
    const raw  = await fetchWithRetry(BMKG.GEMPATERKINI);
    const list = raw?.Infogempa?.gempa;
    if (!Array.isArray(list) || list.length === 0)
      return res.status(502).json({ success: false, message: 'Data gempa terkini tidak tersedia' });

    const earthquakes = list.map(transformEarthquakeData).filter(Boolean);
    res.json({ success: true, source: 'BMKG', type: 'Gempa Terkini', fetchedAt: nowWibIso(), total: earthquakes.length, data: earthquakes });
  } catch (err) {
    console.error('[earthquake/recent]', err.message);
    res.status(502).json({ success: false, message: 'Gagal mengambil data gempa terkini', error: err.message });
  }
});

// ═══════════════════════════════════════════
// ROUTE: EARTHQUAKE FELT (gempadirasakan)
// ═══════════════════════════════════════════
app.get('/api/earthquake/felt', async (req, res) => {
  try {
    const raw  = await fetchWithRetry(BMKG.GEMPADIRASAKAN);
    const list = raw?.Infogempa?.gempa;
    if (!Array.isArray(list) || list.length === 0)
      return res.status(502).json({ success: false, message: 'Data gempa dirasakan tidak tersedia' });

    const earthquakes = list.map(transformEarthquakeData).filter(Boolean);
    res.json({ success: true, source: 'BMKG', type: 'Gempa Dirasakan', fetchedAt: nowWibIso(), total: earthquakes.length, data: earthquakes });
  } catch (err) {
    console.error('[earthquake/felt]', err.message);
    res.status(502).json({ success: false, message: 'Gagal mengambil data gempa dirasakan', error: err.message });
  }
});


// ═══════════════════════════════════════════
// ROUTE: EARTHQUAKE ALIAS FOR FRONTEND (/api/earthquake)
// Frontend lama memanggil /api/earthquake, jadi endpoint ini mengembalikan array gempa.
// ═══════════════════════════════════════════
app.get('/api/earthquake', async (req, res) => {
  try {
    const [recentResult, latestResult] = await Promise.allSettled([
      fetchWithRetry(BMKG.GEMPADIRASAKAN),
      fetchWithRetry(BMKG.AUTOGEMPA),
    ]);

    const recentList = recentResult.status === 'fulfilled'
      ? (recentResult.value?.Infogempa?.gempa || [])
      : [];
    const latest = latestResult.status === 'fulfilled'
      ? latestResult.value?.Infogempa?.gempa
      : null;

    const combined = [...recentList];
    if (latest) {
      const duplicate = combined.some(q =>
        (q.DateTime && latest.DateTime && q.DateTime === latest.DateTime) ||
        (q.Waktu && latest.Waktu && q.Waktu === latest.Waktu && q.Lintang === latest.Lintang)
      );
      if (!duplicate) combined.unshift(latest);
    }

    const earthquakes = combined.map(transformEarthquakeData).filter(Boolean);
    if (earthquakes.length === 0) {
      return res.status(502).json({ success: false, message: 'Data gempa tidak tersedia dari BMKG' });
    }

    res.json({ success: true, source: 'BMKG', type: 'Daftar Gempa', fetchedAt: nowWibIso(), total: earthquakes.length, data: earthquakes });
  } catch (err) {
    console.error('[earthquake]', err.message);
    res.status(502).json({ success: false, message: 'Gagal mengambil data gempa', error: err.message });
  }
});

// ═══════════════════════════════════════════
// ROUTE: DISASTER SUMMARY
// ═══════════════════════════════════════════
app.get('/api/disaster/summary', async (req, res) => {
  try {
    const raw  = await fetchWithRetry(BMKG.GEMPATERKINI);
    const list = raw?.Infogempa?.gempa;
    if (!Array.isArray(list))
      return res.status(502).json({ success: false, message: 'Data tidak tersedia dari BMKG' });

    const earthquakes   = list.map(transformEarthquakeData).filter(Boolean);
    const highRiskCount = earthquakes.filter(eq => ['High','Critical'].includes(eq.ai.riskLevel)).length;
    const anomalyCount  = earthquakes.filter(eq => eq.ai.anomalyDetected).length;
    const tsunamiCount  = earthquakes.filter(eq => {
      const p = (eq.Potensi || '').toLowerCase();
      return p.includes('berpotensi tsunami') && !p.includes('tidak');
    }).length;

    // FIX: gunakan field Magnitude (huruf kapital) bukan magnitude (lowercase)
    const magnitudes    = earthquakes.map(eq => parseFloat(eq.Magnitude)).filter(n => !isNaN(n));
    const avgMagnitude  = magnitudes.length
      ? (magnitudes.reduce((a, b) => a + b, 0) / magnitudes.length).toFixed(1)
      : '0.0';

    let nationalStatus = 'Normal';
    if (highRiskCount >= 3)  nationalStatus = 'Waspada';
    if (highRiskCount >= 7)  nationalStatus = 'Siaga';
    if (highRiskCount >= 10) nationalStatus = 'Awas';

    res.json({
      success  : true,
      source   : 'BMKG',
      fetchedAt: nowWibIso(),
      summary  : {
        totalEarthquakes   : earthquakes.length,
        highRiskEarthquakes: highRiskCount,
        anomalyDetections  : anomalyCount,
        tsunamiAlerts      : tsunamiCount,
        averageMagnitude   : avgMagnitude,
        nationalStatus,
      },
    });
  } catch (err) {
    console.error('[disaster/summary]', err.message);
    res.status(502).json({ success: false, message: 'Gagal membuat ringkasan bencana', error: err.message });
  }
});

// ═══════════════════════════════════════════
// ROUTE: TSUNAMI STATUS
// ═══════════════════════════════════════════
app.get('/api/tsunami/status', async (req, res) => {
  try {
    const [r1, r2] = await Promise.allSettled([
      fetchWithRetry(BMKG.GEMPATERKINI),
      fetchWithRetry(BMKG.GEMPADIRASAKAN),
    ]);

    const list1 = r1.status === 'fulfilled' ? (r1.value?.Infogempa?.gempa || []) : [];
    const list2 = r2.status === 'fulfilled' ? (r2.value?.Infogempa?.gempa || []) : [];

    const seen = new Set();
    const combined = [...list1, ...list2].filter(q => {
      const key = `${q.DateTime}|${q.Lintang}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const alerts = combined
      .filter(q => {
        const p = (q.Potensi || '').toLowerCase();
        return p.includes('berpotensi tsunami') && !p.includes('tidak');
      })
      .map(transformEarthquakeData)
      .filter(Boolean);

    res.json({
      success   : true,
      source    : 'BMKG',
      fetchedAt : nowWibIso(),
      status    : alerts.length > 0 ? 'WASPADA' : 'AMAN',
      alertCount: alerts.length,
      alerts,
    });
  } catch (err) {
    console.error('[tsunami/status]', err.message);
    res.status(502).json({ success: false, message: 'Gagal mengambil status tsunami', error: err.message });
  }
});

// ═══════════════════════════════════════════
// ROUTE: SUMUT REGIONS LIST
// ═══════════════════════════════════════════
app.get('/api/weather/sumut-regions', (req, res) => {
  res.json({ success: true, source: 'Local Mapping', total: sumutRegions.length, data: sumutRegions });
});

// ═══════════════════════════════════════════
// ROUTE: WEATHER SINGLE REGION
// ═══════════════════════════════════════════
app.get('/api/weather/region/:adm4', async (req, res) => {
  const { adm4 } = req.params;
  if (!/^\d{2}\.\d{2}\.\d{2}\.\d{4}$/.test(adm4))
    return res.status(400).json({ success: false, message: 'ADM4 tidak valid. Format: XX.XX.XX.XXXX' });

  try {
    const raw     = await fetchWithRetry(`${BMKG.WEATHER}?adm4=${adm4}`);
    const rawList = raw?.data?.[0]?.cuaca?.flat?.() || [];
    if (rawList.length === 0)
      return res.status(404).json({ success: false, message: 'Data cuaca tidak tersedia untuk wilayah ini' });

    const closest = selectClosestForecast(rawList);
    if (!closest) return res.status(404).json({ success: false, message: 'Tidak dapat menentukan cuaca saat ini' });

    const weather  = parseWeatherEntry(closest);
    const aiResult = classifyWeatherRisk(weather);
    const region   = sumutRegions.find(r => r.adm4 === adm4) || null;

    res.json({
      success  : true,
      source   : 'BMKG',
      fetchedAt: nowWibIso(),
      adm4,
      region,
      weather,
      ai: aiResult ? { ...aiResult, recommendation: getWeatherRec(aiResult.riskLevel) } : null,
    });
  } catch (err) {
    console.error(`[weather/region/${adm4}]`, err.message);
    res.status(502).json({ success: false, message: `Gagal fetch cuaca untuk ${adm4}`, error: err.message });
  }
});

// ═══════════════════════════════════════════
// ROUTE: WEATHER ALL SUMUT (dengan cache)
// ═══════════════════════════════════════════
app.get('/api/weather/sumut', async (req, res) => {
  const forceRefresh = req.query.refresh === '1';

  if (!forceRefresh && isCacheValid('weather', WEATHER_CACHE_TTL)) {
    const exp = Math.round((WEATHER_CACHE_TTL - (Date.now() - cache.weather.timestamp)) / 1000);
    return res.json({
      ...cache.weather.data,
      cache: {
        status   : 'HIT',
        cachedAt : new Date(cache.weather.timestamp).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }),
        expiresIn: `${exp}s`,
      },
    });
  }

  const t0 = Date.now();
  console.log(`[Weather] Mulai fetch ${sumutRegions.length} wilayah...`);

  const validRegions   = sumutRegions.filter(r => r.adm4);
  const invalidRegions = sumutRegions.filter(r => !r.adm4).map(r => ({
    city: r.city, representativeArea: r.representativeArea, adm4: null,
    latitude: r.latitude, longitude: r.longitude,
    status: 'ADM4 belum tersedia', fetchedAt: null, weather: null, ai: null,
  }));

  const tasks = validRegions.map((region, idx) => async () => {
    // Delay antar batch untuk menghindari rate-limit
    if (idx > 0 && idx % CONCURRENCY_LIMIT === 0) {
      await sleep(REQUEST_DELAY_MS);
    }

    try {
      const raw     = await fetchWithRetry(`${BMKG.WEATHER}?adm4=${region.adm4}`, 2);
      const rawList = raw?.data?.[0]?.cuaca?.flat?.() || [];

      if (rawList.length === 0) return {
        ...region, status: 'Data cuaca tidak tersedia', fetchedAt: nowWibIso(), weather: null, ai: null,
      };

      const closest = selectClosestForecast(rawList);
      if (!closest) return {
        ...region, status: 'Tidak dapat menentukan cuaca saat ini', fetchedAt: nowWibIso(), weather: null, ai: null,
      };

      const weather  = parseWeatherEntry(closest);
      const aiResult = classifyWeatherRisk(weather);

      return {
        city             : region.city,
        representativeArea: region.representativeArea,
        adm4             : region.adm4,
        latitude         : region.latitude,
        longitude        : region.longitude,
        status           : 'OK',
        fetchedAt        : nowWibIso(),
        weather,
        ai: aiResult ? { ...aiResult, recommendation: getWeatherRec(aiResult.riskLevel) } : null,
      };
    } catch (err) {
      console.warn(`[Weather] ${region.city} (${region.adm4}): ${err.message}`);
      return {
        city: region.city, representativeArea: region.representativeArea,
        adm4: region.adm4, latitude: region.latitude, longitude: region.longitude,
        status: 'Gagal fetch dari BMKG', error: err.message,
        fetchedAt: nowWibIso(), weather: null, ai: null,
      };
    }
  });

  const settled = await runConcurrent(tasks, CONCURRENCY_LIMIT);
  const results = [
    ...settled.map(r => r.ok ? r.value : { status: 'Task error', error: r.error?.message, weather: null, ai: null }),
    ...invalidRegions,
  ];

  const active  = results.filter(r => r.status === 'OK').length;
  const failed  = results.filter(r => r.status !== 'OK').length;
  const dur     = ((Date.now() - t0) / 1000).toFixed(1);

  console.log(`[Weather] Selesai: ${active} OK, ${failed} gagal, ${dur}s`);

  const responseData = {
    success      : true,
    source       : 'BMKG',
    type         : 'Prakiraan Cuaca Sumatera Utara',
    fetchedAt    : nowWibIso(),
    total        : results.length,
    activeRegions: active,
    failedRegions: failed,
    fetchDuration: `${dur}s`,
    // Catatan transparan untuk developer/user
    note: [
      'BMKG tidak menyediakan "current weather" realtime melalui API publik.',
      'Data ini berasal dari endpoint prakiraan (forecast) per 3 jam BMKG.',
      'Server memilih entry forecast paling mendekati waktu WIB saat ini.',
      'Untuk wilayah seperti Toba (pegunungan), suhu BMKG mencerminkan kondisi aktual daerah tersebut.',
    ].join(' '),
    data: results,
  };

  const threshold = Math.floor(validRegions.length * 0.5);
  if (active >= threshold) {
    setCache('weather', responseData);
  }

  const cached = active >= threshold;
  res.json({
    ...responseData,
    cache: {
      status   : cached ? 'MISS-SAVED' : 'MISS-NOT-SAVED',
      cachedAt : cached ? new Date(cache.weather.timestamp).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) : null,
      reason   : cached
        ? `${active}/${validRegions.length} region berhasil. Cache diperbarui.`
        : `Hanya ${active}/${validRegions.length} region berhasil. Cache tidak diperbarui.`,
    },
  });
});

// ═══════════════════════════════════════════
// ROUTE: CACHE STATUS & FLUSH
// ═══════════════════════════════════════════
app.get('/api/cache/status', (req, res) => {
  const now = Date.now();
  res.json({
    success: true,
    cache: {
      weather: {
        valid        : isCacheValid('weather', WEATHER_CACHE_TTL),
        cachedAt     : cache.weather.timestamp ? new Date(cache.weather.timestamp).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) : null,
        expiresIn    : cache.weather.timestamp ? `${Math.max(0, Math.round((WEATHER_CACHE_TTL - (now - cache.weather.timestamp)) / 1000))}s` : null,
        activeRegions: cache.weather.data?.activeRegions ?? null,
      },
      earthquake: {
        valid   : isCacheValid('earthquake', EARTHQUAKE_CACHE_TTL),
        cachedAt: cache.earthquake.timestamp ? new Date(cache.earthquake.timestamp).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) : null,
      },
    },
  });
});

app.get('/api/cache/flush', (req, res) => {
  cache.weather    = { data: null, timestamp: 0 };
  cache.earthquake = { data: null, timestamp: 0 };
  console.log('[Cache] Manual flush');
  res.json({ success: true, message: 'Semua cache berhasil dikosongkan.' });
});

/* ══════════════════════════════════════════════
   DATASET & AI/ML ENDPOINTS
   Menggunakan clean_data.csv + hasil model JSON
══════════════════════════════════════════════ */
const path = require('path');
const fs   = require('fs');

const DATASET_DIR = __dirname;
const AIMODEL_DIR = __dirname;

function readJSON(filePath) {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function parseCSV(filePath, limit = null) {
  try {
    const raw  = fs.readFileSync(filePath, 'utf8');
    const lines = raw.trim().split('\n');
    const headers = lines[0].split(',');
    const rows    = (limit ? lines.slice(1, limit + 1) : lines.slice(1)).map(line => {
      const vals = line.split(',');
      const obj  = {};
      headers.forEach((h, i) => {
        const v = vals[i];
        obj[h] = (!isNaN(v) && v !== '' && v !== undefined) ? Number(v) : (v || null);
      });
      return obj;
    });
    return { headers, rows };
  } catch (e) {
    return null;
  }
}

function parsePageInteger(value, fallback, min, max) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= min && number <= max ? number : null;
}

function datasetPagination(query) {
  const limit = parsePageInteger(query.limit, 100, 1, 1000);
  const offset = parsePageInteger(query.offset, 0, 0, Number.MAX_SAFE_INTEGER);
  return limit === null || offset === null ? null : { limit, offset };
}

function invalidDatasetQuery(res) {
  return res.status(400).json({
    success: false,
    message: 'limit harus 1–1000, offset bilangan bulat nonnegatif, dan filter harus berupa satu nilai teks.'
  });
}

// GET /api/data/raw
app.get('/api/data/raw', (req, res) => {
  const pagination = datasetPagination(req.query);
  if (!pagination) return invalidDatasetQuery(res);
  const { limit, offset } = pagination;
  const csv    = parseCSV(path.join(DATASET_DIR, 'raw_data.csv'));
  if (!csv) return res.status(404).json({ success: false, message: 'raw_data.csv tidak ditemukan' });
  const paginated = csv.rows.slice(offset, offset + limit);
  res.json({ success: true, total: csv.rows.length, limit, offset, data: paginated });
});

// GET /api/data/clean
app.get('/api/data/clean', (req, res) => {
  const pagination = datasetPagination(req.query);
  if (!pagination) return invalidDatasetQuery(res);
  const { limit, offset } = pagination;
  if (['zone', 'risk'].some(key =>
    req.query[key] !== undefined && typeof req.query[key] !== 'string'
  )) return invalidDatasetQuery(res);
  const zone = req.query.zone || null;
  const risk = req.query.risk || null;
  const csv    = parseCSV(path.join(DATASET_DIR, 'clean_data.csv'));
  if (!csv) return res.status(404).json({ success: false, message: 'clean_data.csv tidak ditemukan' });
  let rows = csv.rows;
  if (zone) rows = rows.filter(r => r.zone && r.zone.toLowerCase().includes(zone.toLowerCase()));
  if (risk) rows = rows.filter(r => r.risk_level === risk);
  const paginated = rows.slice(offset, offset + limit);
  res.json({ success: true, total: rows.length, limit, offset, filters: { zone, risk }, data: paginated });
});

// GET /api/summary
app.get('/api/summary', (req, res) => {
  const summary = readJSON(path.join(AIMODEL_DIR, 'summary_stats.json'));
  if (!summary) return res.status(404).json({ success: false, message: 'summary_stats.json tidak ditemukan' });
  res.json({ success: true, source: 'BMKG-Synthetic Dataset', fetchedAt: nowWibIso(), data: summary });
});

// GET /api/prediction  (forecast moving average)
app.get('/api/prediction', (req, res) => {
  const forecast = readJSON(path.join(AIMODEL_DIR, 'forecast_result.json'));
  if (!forecast) return res.status(404).json({ success: false, message: 'forecast_result.json tidak ditemukan' });
  res.json({ success: true, method: forecast.method, fetchedAt: nowWibIso(), data: forecast });
});

// GET /api/anomaly
app.get('/api/anomaly', (req, res) => {
  const anomaly = readJSON(path.join(AIMODEL_DIR, 'anomaly_result.json'));
  if (!anomaly) return res.status(404).json({ success: false, message: 'anomaly_result.json tidak ditemukan' });

  // Ambil juga baris anomali dari clean_data
  const csv = parseCSV(path.join(DATASET_DIR, 'clean_data.csv'));
  const anomalyRows = csv ? csv.rows.filter(r => r.anomaly_combined == 1) : [];
  res.json({ success: true, method: anomaly.method, fetchedAt: nowWibIso(),
    summary: { total_anomalies: anomaly.total_anomalies, anomaly_rate_pct: anomaly.anomaly_rate_pct },
    data: anomalyRows.slice(0, 50) });
});

// GET /api/clustering
app.get('/api/clustering', (req, res) => {
  const clustering = readJSON(path.join(AIMODEL_DIR, 'clustering_result.json'));
  if (!clustering) return res.status(404).json({ success: false, message: 'clustering_result.json tidak ditemukan' });
  const csv = parseCSV(path.join(DATASET_DIR, 'clean_data.csv'));
  const clusterRows = csv ? csv.rows.map(r => ({
    id: r.id, lat: r.latitude, lon: r.longitude,
    magnitude: r.magnitude, depth_km: r.depth_km,
    cluster: r.cluster, cluster_label: r.cluster_label,
    zone: r.zone, risk_score: r.risk_score,
  })) : [];
  res.json({ success: true, fetchedAt: nowWibIso(),
    best_k: clustering.selected_k || clustering.best_k,
    selected_k: clustering.selected_k || clustering.best_k,
    best_k_by_silhouette: clustering.best_k_by_silhouette || clustering.best_k,
    silhouette_score: clustering.silhouette_score,
    feature_columns: clustering.feature_columns || [],
    cluster_summary: clustering.cluster_summary,
    elbow_data: clustering.elbow_data,
    data: clusterRows });
});

// GET /api/visualization  (data siap chart: bulanan + distribusi)
app.get('/api/visualization', (req, res) => {
  const forecast = readJSON(path.join(AIMODEL_DIR, 'forecast_result.json'));
  const summary  = readJSON(path.join(AIMODEL_DIR, 'summary_stats.json'));
  const csv      = parseCSV(path.join(DATASET_DIR, 'clean_data.csv'));
  if (!forecast || !summary || !csv) return res.status(404).json({ success: false, message: 'File model tidak ditemukan' });

  // Distribusi magnitudo
  const magDist = {};
  csv.rows.forEach(r => { if(r.magnitude_class) magDist[r.magnitude_class] = (magDist[r.magnitude_class]||0)+1; });

  // Distribusi per zona
  const zoneDist = {};
  csv.rows.forEach(r => { if(r.zone) zoneDist[r.zone] = (zoneDist[r.zone]||0)+1; });

  // Distribusi kedalaman
  const depthDist = { shallow: 0, intermediate: 0, deep: 0 };
  csv.rows.forEach(r => { if(r.depth_class) depthDist[r.depth_class] = (depthDist[r.depth_class]||0)+1; });

  res.json({ success: true, fetchedAt: nowWibIso(),
    monthly_trend  : forecast.monthly_data,
    forecast       : forecast.forecast_periods,
    magnitude_dist : magDist,
    zone_dist      : zoneDist,
    depth_dist     : depthDist,
    risk_dist      : summary.risk_distribution,
    cluster_dist   : summary.cluster_distribution,
  });
});

// ═══════════════════════════════════════════
// 404
// ═══════════════════════════════════════════
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Endpoint tidak ditemukan: ${req.method} ${req.path}` });
});

// ═══════════════════════════════════════════
// GLOBAL ERROR HANDLER
// ═══════════════════════════════════════════
app.use((err, req, res, _next) => {
  console.error('[GlobalError]', err);
  res.status(500).json({ success: false, message: 'Internal server error', error: err.message });
});

// ═══════════════════════════════════════════
// START
// ═══════════════════════════════════════════
if (require.main === module) {
  app.listen(PORT, () => {
    console.log('╔════════════════════════════════════════╗');
    console.log('║  GeoSense AI — BMKG Backend v2.0       ║');
    console.log(`║  http://localhost:${PORT}                ║`);
    console.log(`║  WIB: ${new Date().toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta' })}                    ║`);
    console.log('╚════════════════════════════════════════╝');
  });
}

module.exports = app;
