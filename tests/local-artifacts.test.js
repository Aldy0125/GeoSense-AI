const assert = require("node:assert/strict");
const { test, before, after } = require("node:test");
const { once } = require("node:events");
const os = require("node:os");
const axios = require("axios");
const app = require("../server");

let server;
let baseUrl;
let outboundCalls = 0;
const initialCwd = process.cwd();
const originalGet = axios.get;

before(async () => {
  // A fresh checkout must resolve all artifacts independently of the cwd.
  process.chdir(os.tmpdir());
  axios.get = async () => {
    outboundCalls++;
    throw new Error("External requests are forbidden in this test");
  };
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
  });
  axios.get = originalGet;
  process.chdir(initialCwd);
  assert.equal(outboundCalls, 0);
});

async function read(path) {
  const response = await fetch(baseUrl + path);
  assert.equal(response.status, 200, path);
  return response.json();
}

test("backend starts and loads the committed regional mapping", async () => {
  assert.equal((await read("/")).project, "GeoSense AI");
  const regions = await read("/api/weather/sumut-regions");
  assert.equal(regions.total, 33);
  assert.equal(regions.data.length, regions.total);
  assert.ok(regions.data.some(region => region.city === "Medan"));
});

test("raw and clean datasets are loaded from the repository root", async () => {
  for (const path of ["/api/data/raw", "/api/data/clean"]) {
    const body = await read(path + "?limit=2&offset=1");
    assert.equal(body.success, true);
    assert.equal(body.total, 1000);
    assert.equal(body.limit, 2);
    assert.equal(body.offset, 1);
    assert.equal(body.data.length, 2);
    assert.ok(body.data.every(row => Number.isFinite(row.id)));
  }
});

test("all committed model artifacts are readable through the local API", async () => {
  const summary = await read("/api/summary");
  assert.equal(summary.data.total_records, 1000);
  const prediction = await read("/api/prediction");
  assert.ok(prediction.data.forecast_periods.length > 0);
  const anomaly = await read("/api/anomaly");
  assert.ok(anomaly.summary.total_anomalies > 0);
  assert.ok(anomaly.data.length > 0);
  const clusters = await read("/api/clustering");
  assert.equal(clusters.data.length, 1000);
  assert.ok(clusters.cluster_summary.length > 0);
  const visual = await read("/api/visualization");
  assert.ok(visual.monthly_trend.length > 0);
  assert.ok(Object.keys(visual.zone_dist).length > 0);
});

test("dataset pagination validates complete bounded integer parameters", async () => {
  for (const path of ["/api/data/raw", "/api/data/clean"]) {
    const defaults = await read(path);
    assert.equal(defaults.limit, 100);
    assert.equal(defaults.offset, 0);
    assert.equal(defaults.data.length, 100);

    for (const query of [
      "limit=0", "limit=-1", "limit=1001", "limit=2x", "limit=1.5",
      "limit=", "limit=2&limit=3", "limit[]=2", "offset=-1",
      "offset=1x", "offset=1.5", "offset=9007199254740992",
      "offset=", "offset=0&offset=1",
    ]) {
      const response = await fetch(baseUrl + path + "?" + query);
      assert.equal(response.status, 400, path + "?" + query);
      assert.equal((await response.json()).success, false);
    }
    const last = await read(path + "?limit=1000&offset=999");
    assert.equal(last.data.length, 1);
    const empty = await read(path + "?limit=2&offset=1000");
    assert.equal(empty.total, 1000);
    assert.deepEqual(empty.data, []);
  }
});

test("clean dataset filters are scalar strings and apply before pagination", async () => {
  const path = "/api/data/clean";
  for (const query of ["zone=Medan&zone=Aceh", "zone[]=Medan", "risk[]=Low", "risk=Low&risk=High"]) {
    const response = await fetch(baseUrl + path + "?" + query);
    assert.equal(response.status, 400, query);
    assert.equal((await response.json()).success, false);
  }
  const all = await read(path + "?zone=selat&risk=Moderate&limit=1000");
  assert.ok(all.total > 1);
  assert.equal(all.data.length, all.total);
  assert.ok(all.data.every(row => row.zone.toLowerCase().includes("selat") && row.risk_level === "Moderate"));
  const page = await read(path + "?zone=selat&risk=Moderate&limit=1&offset=1");
  assert.equal(page.total, all.total);
  assert.deepEqual(page.data, all.data.slice(1, 2));
});
