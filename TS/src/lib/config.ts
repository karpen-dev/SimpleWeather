// Config for SimpleWeather. Stored in plugins/JsToBukkit/SimpleWeather/config.json,
// written with the defaults below on first start.

export interface WeatherConfig {
    /** The city name is appended (URL encoded) to this address. */
    apiUrl: string;
    defaultCity: string;
    /** Send the weather of defaultCity to players when they join. */
    welcomeOnJoin: boolean;
    /** How long a result is reused before asking the API again. */
    cacheSeconds: number;
    timeoutMs: number;
}

export const DEFAULTS: WeatherConfig = {
    apiUrl: "https://api.karpen.jp/api/weather/get?city=",
    defaultCity: "Tokyo",
    welcomeOnJoin: true,
    cacheSeconds: 600,
    timeoutMs: 8000
};

export const CONFIG_FILE = "SimpleWeather/config.json";

/** Reads the config, filling every missing or invalid value from DEFAULTS. */
export function loadConfig(plugin: JsToBukkitApi): WeatherConfig {
    let saved: any = null;
    let unreadable = false;

    try {
        saved = plugin.readJSON<any>(CONFIG_FILE, null);
    } catch (e) {
        unreadable = true;
        plugin.logger.warning("Could not read " + CONFIG_FILE + ", using defaults: " + e);
    }

    const config: WeatherConfig = {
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

function pick<T>(source: any, key: string, type: string, fallback: T): T {
    if (source && typeof source[key] === type) {
        return source[key] as T;
    }

    return fallback;
}
