// SimpleWeather - example script for JsToBukkit (TypeScript version).
//   /getweather <city>   shows the weather of a city
//   welcomes players with the weather of the default city (see SimpleWeather/config.json)
//
// Install: copy the contents of dist/ (simpleweather.js and the lib folder) into plugins/JsToBukkit/

import plugin = require("plugin");
import { WeatherConfig, loadConfig } from "./lib/config";
import { WeatherResult, WeatherService, createWeatherService } from "./lib/weather";

const PREFIX = "&e[Weather] &f";

let config: WeatherConfig = loadConfig(plugin);
let service: WeatherService = createService();

function createService(): WeatherService {
    return createWeatherService({
        config: config,
        now: function () { return Date.now(); },
        warn: function (message) { plugin.logger.warning(message); },
        // plugin.httpGet runs off the main thread and calls back on the main thread
        httpGet: function (url, timeoutMs, callback) {
            plugin.httpGet(url, { timeout: timeoutMs }, function (error, response) {
                if (error || !response) {
                    callback(error || "no response", 0, "");
                } else {
                    callback(null, response.status, response.body);
                }
            });
        }
    });
}

function format(result: WeatherResult): string {
    return (result.ok ? "&f" : "&c") + result.text;
}

plugin.onEvent("PlayerJoinEvent", (event) => {
    if (!config.welcomeOnJoin) {
        return;
    }
    const player = event.getPlayer();
    service.lookup(config.defaultCity, (result) => {
        if (player.isOnline()) {
            player.sendMessage(plugin.color(PREFIX + "Weather in " + config.defaultCity + ": " + format(result)));
        }
    });
});

plugin.onCommand("getweather", (cmd) => {
    const city = cmd.args.join(" ").trim();
    if (city === "") {
        return false; // shows the usage below
    }

    if (!service.isCached(city)) {
        cmd.sender.sendMessage(plugin.color("&7Looking up the weather in " + city + "..."));
    }

    service.lookup(city, (result) => {
        cmd.sender.sendMessage(plugin.color(PREFIX + city + ": " + format(result)));
    });

    return true;
}, {
    description: "Shows the current weather of a city",
    usage: "/getweather <city>",
    tabComplete: (cmd) => {
        const typed = cmd.args.join(" ").toLowerCase();
        const suggestions = [config.defaultCity].concat(service.recentCities());
        return suggestions.filter((city, index) =>
            suggestions.indexOf(city) === index && city.toLowerCase().indexOf(typed) === 0);
    }
});

plugin.onEnable(() => {
    // re-read the config on every (re)load so edits apply after /js reloadscript simpleweather
    config = loadConfig(plugin);
    service = createService();
    plugin.logger.info("Weather script loaded (default city: " + config.defaultCity + ")");
});

plugin.onDisable(() => {
    plugin.logger.info("Weather script unloaded");
});
