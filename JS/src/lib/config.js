// Config for SimpleWeather. Stored in plugins/JsToBukkit/SimpleWeather/config.json,
// written with the defaults below on first start.

/** @typedef {{ apiUrl: string, defaultCity: string, welcomeOnJoin: boolean, cacheSeconds: number, timeoutMs: number }} WeatherConfig */

/** @type {WeatherConfig} */
var DEFAULTS = {
    // the city name is appended (URL encoded) to this address
    apiUrl: "https://api.karpen.jp/api/weather/get?city=",
    defaultCity: "Tokyo",
    // send the weather of defaultCity to players when they join
    welcomeOnJoin: true,
    // how long a result is reused before asking the API again
    cacheSeconds: 600,
    timeoutMs: 8000
};

var CONFIG_FILE = "SimpleWeather/config.json";

/**
 * Reads the config, filling every missing or invalid value from DEFAULTS.
 * @param {JsToBukkitApi} plugin
 * @returns {WeatherConfig}
 */
function loadConfig(plugin) {
    /** @type {any} */
    var saved = null;
    var unreadable = false;

    try {
        saved = plugin.readJSON(CONFIG_FILE, null);
    } catch (e) {
        unreadable = true;
        plugin.logger.warning("Could not read " + CONFIG_FILE + ", using defaults: " + e);
    }

    /** @type {WeatherConfig} */
    var config = {
        apiUrl: pick(saved, "apiUrl", "string", DEFAULTS.apiUrl),
        defaultCity: pick(saved, "defaultCity", "string", DEFAULTS.defaultCity),
        welcomeOnJoin: pick(saved, "welcomeOnJoin", "boolean", DEFAULTS.welcomeOnJoin),
        cacheSeconds: Math.max(0, pick(saved, "cacheSeconds", "number", DEFAULTS.cacheSeconds)),
        timeoutMs: Math.max(1, pick(saved, "timeoutMs", "number", DEFAULTS.timeoutMs))
    };

    // only create the file when there is none; a broken file is left alone so it can be fixed by hand
    if (saved === null && !unreadable) {
        try {
            plugin.writeJSON(CONFIG_FILE, config);
        } catch (e) {
            plugin.logger.warning("Could not write " + CONFIG_FILE + ": " + e);
        }
    }
    return config;
}

/**
 * @template T
 * @param {any} source
 * @param {string} key
 * @param {string} type  typeof name the value must have
 * @param {T} fallback
 * @returns {T}
 */
function pick(source, key, type, fallback) {
    if (source && typeof source[key] === type) {
        return source[key];
    }

    return fallback;
}

module.exports = { DEFAULTS: DEFAULTS, CONFIG_FILE: CONFIG_FILE, loadConfig: loadConfig };
