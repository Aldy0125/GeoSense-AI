const assert = require("node:assert/strict");
const { test, before, after } = require("node:test");
const { once } = require("node:events");
const axios = require("axios");
const app = require("../server");

let server;
let baseUrl;
const originalGet = axios.get;
let mockCalls = 0;

before(async () => {
  axios.get = async (url) => {
    mockCalls++;
    if (url.includes("/prakiraan-cuaca?")) {
      return {
        status: 200,
        data: { data: [{ cuaca: [[{
          local_datetime: "2026-01-01 07:00:00",
          t: 25, hu: 75, weather: 1, ws: 4,
        }]] }] },
      };
    }
    assert.match(url, /autogempa\.json$/);
    return {
      status: 200,
      data: { Infogempa: { gempa: {
        Magnitude: "4.5",
        Kedalaman: "35 km",
        Potensi: "Tidak berpotensi tsunami",
        DateTime: "2026-01-01T00:00:00+00:00",
        Wilayah: "Lokasi contoh",
      } } },
    };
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
});

async function assertCurrentWibTimestamp(endpoint, field) {
  const before = Date.now();
  const response = await fetch(baseUrl + endpoint);
  const after = Date.now();
  assert.equal(response.status, 200, endpoint);
  const body = await response.json();
  const value = body[field];
  assert.match(value, /\+07:00$/, endpoint);
  const timestamp = Date.parse(value);
  assert.ok(timestamp >= before && timestamp <= after,
    `${endpoint}: ${value} does not represent the request time`);
  return body;
}

test("root and dataset timestamps carry the real instant with WIB offset", async () => {
  await assertCurrentWibTimestamp("/", "serverTime");
  for (const endpoint of ["/api/summary", "/api/prediction", "/api/anomaly",
                          "/api/clustering", "/api/visualization"]) {
    await assertCurrentWibTimestamp(endpoint, "fetchedAt");
  }
  assert.equal(mockCalls, 0);
});

test("mocked BMKG response distinguishes event time from fetch time", async () => {
  const body = await assertCurrentWibTimestamp("/api/earthquake/latest", "fetchedAt");
  assert.equal(body.data.DateTime, "2026-01-01T00:00:00+00:00");
  assert.equal(mockCalls, 1);
});

test("mocked weather keeps the upstream local forecast time unchanged", async () => {
  const body = await assertCurrentWibTimestamp(
    "/api/weather/region/12.71.14.1006", "fetchedAt");
  assert.equal(body.weather.localDatetime, "2026-01-01 07:00:00");
  assert.equal(mockCalls, 2);
});
