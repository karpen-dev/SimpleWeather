// The weather logic. It does not touch the Bukkit API: the HTTP client and the clock are passed
// in, which keeps it testable in plain Node (see test/).

/** @typedef {import("./config").WeatherConfig} WeatherConfig */
/** @typedef {{ ok: boolean, text: string, cached: boolean }} WeatherResult */
/**
 * Does a GET request. Calls back with an error message (or null), the HTTP status and the body.
 * @typedef {(url: string, timeoutMs: number, callback: (error: string | null, status: number, body: string) => void) => void} HttpGet
 */

var FAILURE_TEXT = "Could not get weather data";

/**
 * @param {{ config: WeatherConfig, httpGet: HttpGet, now: () => number, warn?: (message: string) => void }} options
 */
function createWeatherService(options) {
    var config = options.config;
    var warn = options.warn || function () {};

    /** @type {{ [key: string]: { city: string, at: number, text: string } }} */
    var cache = {};

    /** @type {{ [key: string]: Array<(result: WeatherResult) => void> }} */
    var pending = {};

    /** @param {string} city */
    function keyOf(city) {
        return String(city).trim().toLowerCase();
    }

    /** @param {string} city */
    function freshEntry(city) {
        var entry = cache[keyOf(city)];

        if (entry && options.now() - entry.at < config.cacheSeconds * 1000) {
            return entry;
        }

        return null;
    }

    /**
     * Looks the weather up (from the cache when possible). The callback is called exactly once.
     * @param {string} city
     * @param {(result: WeatherResult) => void} callback
     */
    function lookup(city, callback) {
        var key = keyOf(city);

        var hit = freshEntry(city);
        if (hit) {
            callback({ ok: true, text: hit.text, cached: true });
            return;
        }

        // several players asking for the same city at once share one request
        if (pending[key]) {
            pending[key].push(callback);
            return;
        }

        pending[key] = [callback];

        var url = config.apiUrl + encodeURIComponent(String(city).trim());
        options.httpGet(url, config.timeoutMs, function (error, status, body) {
            var waiting = pending[key] || [];
            delete pending[key];

            var parsed = parseResponse(error, status, body);
            if (parsed.ok) {
                cache[key] = { city: String(city).trim(), at: options.now(), text: parsed.text };
            } else if (parsed.detail) {
                warn("Weather lookup for '" + city + "' failed: " + parsed.detail);
            }

            var result = { ok: parsed.ok, text: parsed.text, cached: false };
            for (var i = 0; i < waiting.length; i++) {
                waiting[i](result);
            }
        });
    }

    /** City names asked for recently, newest first (used for tab completion). */
    function recentCities() {
        var entries = [];

        for (var key in cache) {
            entries.push(cache[key]);
        }

        entries.sort(function (a, b) { return b.at - a.at; });

        return entries.slice(0, 10).map(function (e) { return e.city; });
    }

    return {
        lookup: lookup,
        isCached: function (/** @type {string} */ city) { return freshEntry(city) !== null; },
        recentCities: recentCities
    };
}

/**
 * Turns an API response into text.
 * Expected body: { "cod": 200, "weather": [{ "main": "Clear" }], "main": { "temp": 21.5 } }
 * or an error such as { "cod": "404", "message": "city not found" }.
 * @param {string | null} error
 * @param {number} status
 * @param {string} body
 * @returns {{ ok: boolean, text: string, detail?: string }}
 */
function parseResponse(error, status, body) {
    if (error) {
        return { ok: false, text: FAILURE_TEXT, detail: error };
    }

    /** @type {any} */
    var data;
    try {
        data = JSON.parse(body);
    } catch (e) {
        return { ok: false, text: FAILURE_TEXT, detail: "HTTP " + status + ", the response is not JSON" };
    }

    if (!data || String(data.cod) !== "200") {
        var message = data && data.message ? String(data.message) : "API error";
        return { ok: false, text: capitalize(message), detail: "HTTP " + status + ": " + message };
    }

    if (!data.weather || !data.weather[0] || !data.main || typeof data.main.temp !== "number") {
        return { ok: false, text: FAILURE_TEXT, detail: "the response has no weather data" };
    }

    return { ok: true, text: data.weather[0].main + ", " + data.main.temp + "\u00B0C" };
}

/** @param {string} text */
function capitalize(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
}

module.exports = { createWeatherService: createWeatherService, parseResponse: parseResponse, FAILURE_TEXT: FAILURE_TEXT };
