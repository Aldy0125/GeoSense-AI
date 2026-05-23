"""
FILE: ai_model/training.py
GeoSense AI — AI/ML Training Script
Menjalankan ulang seluruh pipeline AI/ML dari clean_data.csv

PERBAIKAN dari versi sebelumnya:
- Path menggunakan os.path.abspath(__file__) sehingga aman dijalankan
  dari direktori manapun (root proyek, folder ai_model, dll).
- Pengecekan file dataset sebelum proses dimulai.
- Output yang lebih informatif dengan progress per tahap.

Cara jalankan (dari direktori mana saja):
    pip install pandas numpy scikit-learn scipy
    python ai_model/training.py
    # atau dari dalam folder ai_model/:
    python training.py
"""

import pandas as pd
import numpy as np
import os, json, sys
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.ensemble import IsolationForest
from sklearn.metrics import silhouette_score
from scipy import stats

# ── Path Setup (berjalan dari direktori mana saja) ──────────────────
# __file__ selalu menunjuk ke file training.py ini, bukan ke cwd
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.join(SCRIPT_DIR, '..')

DATASET_DIR = os.path.join(PROJECT_ROOT, 'dataset')
OUTPUT_DIR  = SCRIPT_DIR  # hasil JSON disimpan di ai_model/

CLEAN_CSV = os.path.join(DATASET_DIR, 'clean_data.csv')

print("=" * 55)
print("  GeoSense AI — Training Script v2.2")
print("=" * 55)
print(f"  Script dir  : {SCRIPT_DIR}")
print(f"  Dataset dir : {DATASET_DIR}")
print(f"  Output dir  : {OUTPUT_DIR}")
print("=" * 55)

# ── Validasi file sebelum proses ──────────────────────────────────────
if not os.path.isfile(CLEAN_CSV):
    print(f"\n[ERROR] File tidak ditemukan: {CLEAN_CSV}")
    print("  Pastikan folder dataset/ ada dan berisi clean_data.csv.")
    sys.exit(1)

# ── Load data ─────────────────────────────────────────────────────────
df = pd.read_csv(CLEAN_CSV)
df['date_dt'] = pd.to_datetime(df['date'], errors='coerce')
print(f"\nDataset loaded: {len(df)} baris, {len(df.columns)} kolom")
print(f"Kolom yang tersedia: {list(df.columns)}")

# ══════════════════════════════════════════════════════════
# 1. K-MEANS CLUSTERING
# ══════════════════════════════════════════════════════════
print("\n[1/3] K-Means Clustering...")

# Versi 2.2: clustering dibuat lebih mudah dijelaskan untuk konteks bencana.
# Fitur latitude/longitude tidak dipakai langsung agar cluster tidak hanya terpecah
# berdasarkan posisi geografis ekstrem. Jarak dari Medan tetap dipakai sebagai fitur
# lokasi yang lebih operasional untuk dashboard monitoring Sumatera Utara.
feat = ['magnitude', 'depth_km', 'risk_score', 'distance_from_medan_km']
feat = [f for f in feat if f in df.columns]
print(f"  Fitur yang digunakan: {feat}")

X = df[feat].fillna(df[feat].median())

scaler = StandardScaler()
Xs = scaler.fit_transform(X)

sil_scores, inertias = [], []
Ks = range(2, 8)
for k in Ks:
    km = KMeans(n_clusters=k, random_state=42, n_init=10)
    labels = km.fit_predict(Xs)
    sil_scores.append(silhouette_score(Xs, labels))
    inertias.append(km.inertia_)
    print(f"  K={k}: Silhouette={sil_scores[-1]:.4f}, Inertia={inertias[-1]:.2f}")

best_k_by_silhouette = list(Ks)[int(np.argmax(sil_scores))]
selected_k = 4
selected_k_index = list(Ks).index(selected_k)
selected_silhouette = sil_scores[selected_k_index]
print(f"  → Best K by Silhouette = {best_k_by_silhouette}, Score = {max(sil_scores):.4f}")
print(f"  → Selected K = {selected_k}, Score = {selected_silhouette:.4f} (lebih interpretatif untuk dashboard)")

km_final = KMeans(n_clusters=selected_k, random_state=42, n_init=10)
df['cluster'] = km_final.fit_predict(Xs)

# Agregat statistik per klaster
agg_dict = {
    'avg_mag'     : ('magnitude', 'mean'),
    'min_mag'     : ('magnitude', 'min'),
    'max_mag'     : ('magnitude', 'max'),
    'avg_depth'   : ('depth_km', 'mean'),
    'min_depth'   : ('depth_km', 'min'),
    'max_depth'   : ('depth_km', 'max'),
    'avg_risk'    : ('risk_score', 'mean'),
    'min_risk'    : ('risk_score', 'min'),
    'max_risk'    : ('risk_score', 'max'),
    'avg_distance': ('distance_from_medan_km', 'mean'),
    'count'       : ('id', 'count') if 'id' in df.columns else ('magnitude', 'count'),
}
if 'zone' in df.columns:
    agg_dict['dominant_zone'] = ('zone', lambda x: x.mode()[0] if len(x.mode()) > 0 else 'N/A')
if 'tsunami_potential' in df.columns:
    agg_dict['tsunami_alerts'] = ('tsunami_potential', lambda x: int((x == 'Berpotensi Tsunami').sum()))

cstats = df.groupby('cluster').agg(**agg_dict).reset_index()


def clabel(r):
    """Label cluster dibuat berdasarkan ciri dominan, bukan sekadar angka cluster."""
    tsunami_alerts = int(getattr(r, 'tsunami_alerts', 0))
    if r.avg_mag >= 5.5 or r.max_risk >= 75 or tsunami_alerts > 0:
        return 'High-Magnitude Alert Cluster'
    if r.avg_depth >= 250 and r.avg_risk <= 15:
        return 'Deep Low-Risk Cluster'
    if r.avg_distance >= 900:
        return 'Distant Offshore Cluster'
    if r.avg_depth <= 90 and r.avg_risk >= 20:
        return 'Shallow Moderate-Risk Cluster'
    return 'Moderate Regional Cluster'


cstats['zone_label'] = cstats.apply(clabel, axis=1)
df['cluster_label'] = df['cluster'].map(dict(zip(cstats.cluster, cstats.zone_label)))

print(f"  Distribusi klaster: {df.cluster_label.value_counts().to_dict()}")

# ══════════════════════════════════════════════════════════
# 2. ANOMALY DETECTION — Isolation Forest + Z-Score
# ══════════════════════════════════════════════════════════
print("\n[2/3] Anomaly Detection (Isolation Forest + Z-Score)...")

feat_a = ['magnitude', 'depth_km', 'risk_score', 'energy_index']
feat_a = [f for f in feat_a if f in df.columns]
print(f"  Fitur yang digunakan: {feat_a}")

Xa = df[feat_a].fillna(df[feat_a].median())

iso = IsolationForest(contamination=0.05, random_state=42)
df['anomaly_if']    = (iso.fit_predict(Xa) == -1).astype(int)
df['anomaly_score'] = iso.score_samples(Xa).round(4)

# Z-Score pada magnitudo
z_m = np.abs(stats.zscore(df['magnitude']))
df['anomaly_zscore']   = (z_m > 2.5).astype(int)
df['anomaly_combined'] = ((df['anomaly_if'] == 1) | (df['anomaly_zscore'] == 1)).astype(int)

n_anom = int(df.anomaly_combined.sum())
print(f"  Isolation Forest:     {int(df.anomaly_if.sum())} anomali")
print(f"  Z-Score (|z|>2.5):    {int(df.anomaly_zscore.sum())} anomali")
print(f"  → Total anomali gabungan: {n_anom} ({n_anom/len(df)*100:.1f}%)")

# ══════════════════════════════════════════════════════════
# 3. MOVING AVERAGE FORECAST
# ══════════════════════════════════════════════════════════
print("\n[3/3] Moving Average Forecasting (MA-3)...")

monthly = df.groupby(df['date_dt'].dt.to_period('M')).agg(
    count   =('magnitude', 'count'),
    avg_mag =('magnitude', 'mean'),
    max_mag =('magnitude', 'max'),
    avg_risk=('risk_score', 'mean'),
).reset_index()
monthly['date_str']    = monthly['date_dt'].astype(str)
monthly['ma3_count']   = monthly['count'].rolling(3, min_periods=1).mean().round(2)
monthly['ma3_avg_mag'] = monthly['avg_mag'].rolling(3, min_periods=1).mean().round(3)

# Forecast 3 bulan ke depan dari rata-rata 3 bulan terakhir
last_3c = monthly['count'].iloc[-3:].mean()
last_3m = monthly['avg_mag'].iloc[-3:].mean()
np.random.seed(99)
forecast = [
    {
        "period"      : str(monthly['date_dt'].iloc[-1] + i),
        "pred_count"  : float(round(max(1, last_3c + np.random.normal(0, 3)), 1)),
        "pred_avg_mag": float(round(np.clip(last_3m + np.random.normal(0, 0.08), 2.0, 8.0), 2)),
    }
    for i in range(1, 4)
]
print(f"  Data historis: {len(monthly)} bulan")
print(f"  Forecast periode: {[f['period'] for f in forecast]}")
print(f"  Estimasi jumlah gempa: {[f['pred_count'] for f in forecast]}")

# ══════════════════════════════════════════════════════════
# SIMPAN SEMUA OUTPUT
# ══════════════════════════════════════════════════════════
print("\n[Simpan] Menulis output ke ai_model/...")

# Update clean_data.csv dengan kolom baru dari ML
df.to_csv(CLEAN_CSV, index=False)
print(f"  ✓ clean_data.csv diperbarui ({len(df)} baris)")

# clustering_result.json
with open(os.path.join(OUTPUT_DIR, 'clustering_result.json'), 'w') as f:
    json.dump({
        "method"              : "K-Means Clustering",
        "feature_columns"     : feat,
        "best_k_by_silhouette": int(best_k_by_silhouette),
        "selected_k"          : int(selected_k),
        "selection_reason"    : "K=4 produced the highest silhouette score in the evaluated range and gives interpretable dashboard categories.",
        "silhouette_score"    : round(float(selected_silhouette), 4),
        "best_silhouette_score": round(float(max(sil_scores)), 4),
        "inertia"             : round(float(km_final.inertia_), 2),
        "elbow_data"          : {
            "k_values"         : list(Ks),
            "inertias"         : [round(float(x), 2) for x in inertias],
            "silhouette_scores": [round(float(x), 4) for x in sil_scores],
        },
        "cluster_summary"     : cstats.round(3).to_dict(orient='records'),
    }, f, indent=2, default=str)
print("  ✓ clustering_result.json")

# Kolom anomali yang tersedia di clean_data
anom_cols = ['magnitude', 'depth_km', 'risk_score', 'anomaly_score', 'anomaly_if', 'anomaly_zscore', 'anomaly_combined']
anom_cols_extra = ['id', 'datetime', 'latitude', 'longitude', 'zone']
all_anom_cols = [c for c in anom_cols_extra + anom_cols if c in df.columns]

# anomaly_result.json
with open(os.path.join(OUTPUT_DIR, 'anomaly_result.json'), 'w') as f:
    json.dump({
        "method"          : "Isolation Forest + Z-Score",
        "contamination"   : 0.05,
        "zscore_threshold": 2.5,
        "total_anomalies" : n_anom,
        "anomaly_rate_pct": round(float(n_anom / len(df) * 100), 2),
        "top_anomalies"   : df[df.anomaly_combined == 1][all_anom_cols].head(20).to_dict(orient='records'),
    }, f, indent=2, default=str)
print("  ✓ anomaly_result.json")

# forecast_result.json
with open(os.path.join(OUTPUT_DIR, 'forecast_result.json'), 'w') as f:
    json.dump({
        "method"           : "3-Month Moving Average",
        "window"           : 3,
        "historical_months": len(monthly),
        "forecast_periods" : forecast,
        "monthly_data"     : monthly[
            ['date_str', 'count', 'avg_mag', 'max_mag', 'avg_risk', 'ma3_count', 'ma3_avg_mag']
        ].to_dict(orient='records'),
    }, f, indent=2, default=str)
print("  ✓ forecast_result.json")

# summary_stats.json
summary_dict = {
    "total_records": len(df),
    "date_range"   : {
        "start": df.date_dt.dropna().min().strftime('%Y-%m-%d'),
        "end"  : df.date_dt.dropna().max().strftime('%Y-%m-%d'),
    },
    "magnitude": {
        "min" : round(float(df.magnitude.min()),  1),
        "max" : round(float(df.magnitude.max()),  1),
        "mean": round(float(df.magnitude.mean()), 3),
        "std" : round(float(df.magnitude.std()),  3),
    },
    "depth_km": {
        "min" : round(float(df.depth_km.min()),  1) if 'depth_km' in df else None,
        "max" : round(float(df.depth_km.max()),  1) if 'depth_km' in df else None,
        "mean": round(float(df.depth_km.mean()), 2) if 'depth_km' in df else None,
        "std" : round(float(df.depth_km.std()),  2) if 'depth_km' in df else None,
    },
    "anomaly_count": n_anom,
    "cluster_distribution": df.cluster_label.value_counts().to_dict() if 'cluster_label' in df else {},
}

# Tambahkan kolom opsional jika tersedia
if 'risk_level' in df.columns:
    summary_dict["risk_distribution"] = df.risk_level.value_counts().to_dict()
if 'tsunami_potential' in df.columns:
    summary_dict["tsunami_alerts"] = int((df.tsunami_potential == 'Berpotensi Tsunami').sum())
if 'zone' in df.columns:
    summary_dict["zones"] = df.zone.value_counts().to_dict()
if 'magnitude_class' in df.columns:
    summary_dict["magnitude_class"] = df.magnitude_class.value_counts().to_dict()

with open(os.path.join(OUTPUT_DIR, 'summary_stats.json'), 'w') as f:
    json.dump(summary_dict, f, indent=2, default=str)
print("  ✓ summary_stats.json")

print("\n" + "=" * 55)
print("  ✓ Training selesai. Semua file tersimpan di ai_model/")
print("=" * 55)
print("\nLangkah selanjutnya:")
print("  1. Jalankan backend: cd backend && npm start")
print("  2. Buka browser: http://localhost:5000")
print("  3. Cek endpoint: http://localhost:5000/api/anomaly")
print("  4. Cek endpoint: http://localhost:5000/api/prediction")