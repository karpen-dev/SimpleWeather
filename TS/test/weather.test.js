// Unit tests for the weather logic and the config loader. Run with: npm test (compiles first, tests the compiled JavaScript)
const test = require('node:test');
const assert = require('node:assert');
const { createWeatherService, parseResponse, FAILURE_TEXT } = require('../dist/lib/weather');
const { loadConfig, DEFAULTS } = require('../dist/lib/config');

const OK_BODY = JSON.stringify({ cod: 200, weather: [{ main: 'Clear' }], main: { temp: 21.5 } });

/** A fake HTTP client that records requests and answers when the test says so. */
function fakeHttp(answer) {
    const calls = [];

    const httpGet = (url, timeoutMs, callback) => {
        calls.push({ url, timeoutMs, callback });
        if (answer) { answer(callback, url); }
    };

    return { calls, httpGet };
}

function makeService(http, overrides) {
    const clock = { t: 1000000 };

    const service = createWeatherService({
        config: Object.assign({}, DEFAULTS, { cacheSeconds: 60 }, overrides || {}),
        httpGet: http.httpGet,
        now: () => clock.t,
        warn: () => {}
    });

    return { service, clock };
}

test('formats a successful response', () => {
    assert.deepStrictEqual(parseResponse(null, 200, OK_BODY), { ok: true, text: 'Clear, 21.5\u00B0C' });
});

test('shows the API error message when the city is unknown', () => {
    const r = parseResponse(null, 404, JSON.stringify({ cod: '404', message: 'city not found' }));

    assert.strictEqual(r.ok, false);
    assert.strictEqual(r.text, 'City not found');
});

test('connection errors and broken bodies give the friendly text', () => {
    assert.strictEqual(parseResponse('SocketTimeoutException: Read timed out', 0, '').text, FAILURE_TEXT);
    assert.strictEqual(parseResponse(null, 502, '<html>Bad gateway</html>').text, FAILURE_TEXT);
    assert.strictEqual(parseResponse(null, 200, JSON.stringify({ cod: 200 })).text, FAILURE_TEXT);
});

test('lookup URL-encodes the city (spaces, ampersands, unicode)', () => {
    const http = fakeHttp((cb) => cb(null, 200, OK_BODY));
    const { service } = makeService(http, { apiUrl: 'http://x/weather?city=' });

    service.lookup('New York & Co \u6771\u4EAC', () => {});

    assert.strictEqual(http.calls[0].url, 'http://x/weather?city=' + encodeURIComponent('New York & Co \u6771\u4EAC'));
    assert.strictEqual(http.calls[0].timeoutMs, DEFAULTS.timeoutMs);
});

test('results are cached until cacheSeconds has passed', () => {
    const http = fakeHttp((cb) => cb(null, 200, OK_BODY));
    const { service, clock } = makeService(http);

    const results = [];

    service.lookup('Tokyo', (r) => results.push(r));
    service.lookup('  tokyo ', (r) => results.push(r));

    assert.strictEqual(http.calls.length, 1);
    assert.deepStrictEqual(results.map((r) => r.cached), [false, true]);
    assert.strictEqual(service.isCached('TOKYO'), true);

    clock.t += 61 * 1000;
    assert.strictEqual(service.isCached('Tokyo'), false);

    service.lookup('Tokyo', (r) => results.push(r));
    assert.strictEqual(http.calls.length, 2);
});

test('simultaneous lookups of one city share a single request', () => {
    const http = fakeHttp();            // never answers by itself
    const { service } = makeService(http);
    const results = [];

    service.lookup('Paris', (r) => results.push(r));
    service.lookup('paris', (r) => results.push(r));
    service.lookup('Paris', (r) => results.push(r));

    assert.strictEqual(http.calls.length, 1);
    assert.strictEqual(results.length, 0);

    http.calls[0].callback(null, 200, OK_BODY);
    assert.strictEqual(results.length, 3);
    assert.ok(results.every((r) => r.ok && r.text === 'Clear, 21.5\u00B0C'));
});

test('failures are not cached and can be retried', () => {
    let fail = true;
    const http = fakeHttp((cb) => (fail ? cb('boom', 0, '') : cb(null, 200, OK_BODY)));
    const { service } = makeService(http);
    let last;

    service.lookup('Rome', (r) => { last = r; });
    assert.deepStrictEqual([last.ok, last.text], [false, FAILURE_TEXT]);

    fail = false;

    service.lookup('Rome', (r) => { last = r; });
    assert.strictEqual(last.ok, true);
    assert.strictEqual(http.calls.length, 2);
});

test('recentCities lists cached cities newest first', () => {
    const http = fakeHttp((cb) => cb(null, 200, OK_BODY));
    const { service, clock } = makeService(http);

    service.lookup('Tokyo', () => {});
    clock.t += 10;
    service.lookup('Berlin', () => {});

    assert.deepStrictEqual(service.recentCities(), ['Berlin', 'Tokyo']);
});

// ---- config ----

function fakePlugin(files) {
    const logs = [];
    return {
        files, logs,
        logger: { info: (m) => logs.push(m), warning: (m) => logs.push(m), severe: (m) => logs.push(m) },
        readJSON(path, fallback) {
            if (!(path in files)) { return fallback; }
            return JSON.parse(files[path]);
        },
        writeJSON(path, value) { files[path] = JSON.stringify(value); }
    };
}

test('first start writes the default config', () => {
    const plugin = fakePlugin({});

    assert.deepStrictEqual(loadConfig(plugin), DEFAULTS);
    assert.deepStrictEqual(JSON.parse(plugin.files['SimpleWeather/config.json']), DEFAULTS);
});

test('config values are validated and missing ones filled in', () => {
    const plugin = fakePlugin({
        'SimpleWeather/config.json': JSON.stringify({ defaultCity: 'Oslo', cacheSeconds: 'lots', welcomeOnJoin: false, timeoutMs: -5 })
    });
    const config = loadConfig(plugin);

    assert.strictEqual(config.defaultCity, 'Oslo');
    assert.strictEqual(config.welcomeOnJoin, false);
    assert.strictEqual(config.cacheSeconds, DEFAULTS.cacheSeconds);   // wrong type -> default
    assert.strictEqual(config.timeoutMs, 1);                          // clamped
    assert.strictEqual(config.apiUrl, DEFAULTS.apiUrl);
});

test('a corrupt config file falls back to the defaults and is not overwritten', () => {
    const plugin = fakePlugin({ 'SimpleWeather/config.json': '{ not json' });

    assert.deepStrictEqual(loadConfig(plugin), DEFAULTS);
    assert.strictEqual(plugin.files['SimpleWeather/config.json'], '{ not json');
    assert.ok(plugin.logs.some((l) => l.indexOf('using defaults') >= 0));
});
