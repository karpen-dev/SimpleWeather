// The weather logic. It does not touch the Bukkit API: the HTTP client and the clock are passed
// in, which keeps it testable in plain Node (see test/).

import { WeatherConfig } from "./config";

export interface WeatherResult {
    ok: boolean;
    text: string;
    /** true when the answer came from the cache */
    cached: boolean;
}

/** Does a GET request. Calls back with an error message (or null), the HTTP status and the body. */
export type HttpGet = (
    url: string,
    timeoutMs: number,
    callback: (error: string | null, status: number, body: string) => void
) => void;

export interface WeatherServiceOptions {
    config: WeatherConfig;
    httpGet: HttpGet;
    now: () => number;
    warn?: (message: string) => void;
}

export interface WeatherService {
    /** Looks the weather up (from the cache when possible). The callback is called exactly once. */
    lookup(city: string, callback: (result: WeatherResult) => void): void;
    isCached(city: string): boolean;
    /** City names asked for recently, newest first (used for tab completion). */
    recentCities(): string[];
}

export const FAILURE_TEXT = "Could not get weather data";

interface CacheEntry {
    city: string;
    at: number;
    text: string;
}

export function createWeatherService(options: WeatherServiceOptions): WeatherService {
    const config = options.config;
    const warn = options.warn || function (message: string) { /* ignore */ };

    const cache: { [key: string]: CacheEntry } = {};
    const pending: { [key: string]: Array<(result: WeatherResult) => void> } = {};

    function keyOf(city: string): string {
        return String(city).trim().toLowerCase();
    }

    function freshEntry(city: string): CacheEntry | null {
        const entry = cache[keyOf(city)];
        if (entry && options.now() - entry.at < config.cacheSeconds * 1000) {
            return entry;
        }

        return null;
    }

    function lookup(city: string, callback: (result: WeatherResult) => void): void {
        const key = keyOf(city);

        const hit = freshEntry(city);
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

        const url = config.apiUrl + encodeURIComponent(String(city).trim());
        options.httpGet(url, config.timeoutMs, function (error, status, body) {
            const waiting = pending[key] || [];
            delete pending[key];

            const parsed = parseResponse(error, status, body);
            if (parsed.ok) {
                cache[key] = { city: String(city).trim(), at: options.now(), text: parsed.text };
            } else if (parsed.detail) {
                warn("Weather lookup for '" + city + "' failed: " + parsed.detail);
            }

            const result: WeatherResult = { ok: parsed.ok, text: parsed.text, cached: false };
            for (let i = 0; i < waiting.length; i++) {
                waiting[i](result);
            }
        });
    }

    function recentCities(): string[] {
        const entries: CacheEntry[] = [];
        for (const key in cache) {
            entries.push(cache[key]);
        }
        entries.sort(function (a, b) { return b.at - a.at; });
        return entries.slice(0, 10).map(function (e) { return e.city; });
    }

    return {
        lookup: lookup,
        isCached: function (city: string) { return freshEntry(city) !== null; },
        recentCities: recentCities
    };
}

export interface ParsedResponse {
    ok: boolean;
    text: string;
    detail?: string;
}

/**
 * Turns an API response into text.
 * Expected body: { "cod": 200, "weather": [{ "main": "Clear" }], "main": { "temp": 21.5 } }
 * or an error such as { "cod": "404", "message": "city not found" }.
 */
export function parseResponse(error: string | null, status: number, body: string): ParsedResponse {
    if (error) {
        return { ok: false, text: FAILURE_TEXT, detail: error };
    }

    let data: any;
    try {
        data = JSON.parse(body);
    } catch (e) {
        return { ok: false, text: FAILURE_TEXT, detail: "HTTP " + status + ", the response is not JSON" };
    }

    if (!data || String(data.cod) !== "200") {
        const message = data && data.message ? String(data.message) : "API error";
        return { ok: false, text: capitalize(message), detail: "HTTP " + status + ": " + message };
    }

    if (!data.weather || !data.weather[0] || !data.main || typeof data.main.temp !== "number") {
        return { ok: false, text: FAILURE_TEXT, detail: "the response has no weather data" };
    }

    return { ok: true, text: data.weather[0].main + ", " + data.main.temp + "\u00B0C" };
}

function capitalize(text: string): string {
    return text.charAt(0).toUpperCase() + text.slice(1);
}
