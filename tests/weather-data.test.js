const assert = require("node:assert/strict");
const { test, before, after } = require("node:test");
const { once } = require("node:events");
const axios = require("axios");
const app = require("../server");

const sample = {
  local_datetime: "2026-01-01 07:00:00",
  t: 25, hu: 75, weather: 0, ws: 4,
  wd: "N", wd_deg: 0, vs_text: "> 10 km", tcc: 0,
};
let server;
let baseUrl;
let current;
const originalGet = axios.get;

before(async () => {
  axios.get = async (url) => {
    assert.match(url, /^https:\/\/api\.bmkg\.go\.id\/publik\/prakiraan-cuaca\?adm4=/);
    return { status: 200, data: { data: [{ cuaca: [[current]] }] } };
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

async function getWeather(patch, endpoint = "/api/weather/region/12.71.14.1006") {
  current = { ...sample, ...patch };
  const response = await fetch(baseUrl + endpoint);
  assert.equal(response.status, 200);
  return response.json();
}

test("numeric zero is a measurement, not missing data", async () => {
  const body = await getWeather({ t: "0", hu: 0, ws: "0", vs_text: "0 m" });
  for (const field of ["temperature", "humidity", "windSpeed", "windDirectionDeg",
                       "visibility", "cloudCover", "weatherCode"]) {
    assert.equal(body.weather[field], 0, field);
  }
  assert.equal(body.weather.weatherCondition, "Cerah");
  assert.equal(body.ai.riskLevel, "Low");
});

test("decimal measurements remain numeric, including negative temperatures", async () => {
  const body = await getWeather({ t: "-2.5", hu: "85", ws: "20.5", tcc: 45.5 });
  assert.equal(body.weather.temperature, -2.5);
  assert.equal(body.weather.humidity, 85);
  assert.equal(body.weather.windSpeed, 20.5);
  assert.equal(body.weather.visibility, 10);
  assert.equal(body.weather.cloudCover, 45.5);
  assert.equal(body.ai.riskScore, 45);
});

test("missing or malformed measurements are null and no score is fabricated", async () => {
  for (const patch of [
    { t: null }, { hu: "" }, { ws: "not available" }, { t: "23x" },
    { hu: "Infinity" }, { ws: true }, { weather: null }, { weather: 999 },
  ]) {
    const body = await getWeather(patch);
    assert.equal(body.ai, null, JSON.stringify(patch));
  }
  const body = await getWeather({
    t: "23x", hu: "Infinity", ws: true, wd_deg: "", tcc: null, vs_text: "unknown",
  });
  for (const field of ["temperature", "humidity", "windSpeed", "windDirectionDeg",
                       "visibility", "cloudCover"]) {
    assert.equal(body.weather[field], null, field);
  }
});

test("regional aggregate also preserves zero and omits score for missing fields", async () => {
  const body = await getWeather({ ws: 0, hu: undefined },
    "/api/weather/sumut?refresh=1");
  const loaded = body.data.filter(item => item.status === "OK");
  assert.ok(loaded.length > 0);
  for (const item of loaded) {
    assert.equal(item.weather.windSpeed, 0);
    assert.equal(item.weather.humidity, null);
    assert.equal(item.ai, null);
  }
});
