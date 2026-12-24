// SimpleWeather - example script for JsToBukkit.
//   /getweather <city>   shows the weather of a city
//   welcomes players with the weather of the default city (see SimpleWeather/config.json)
//
// Install: copy the contents of dist/ (simpleweather.js and the lib folder) into plugins/JsToBukkit/

var plugin = require('plugin');
var configLib = require('./lib/config');
var weatherLib = require('./lib/weather');

var PREFIX = "&e[Weather] &f";

/** @type {import("./lib/config").WeatherConfig} */
var config = configLib.loadConfig(plugin);
var service = createService();

function createService() {
    return weatherLib.createWeatherService({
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

/**
 * @param {string} city
 * @param {BukkitCommandSender} target
 */
function tellWeather(city, target) {
    service.lookup(city, function (result) {
        var color = result.ok ? "&f" : "&c";
        target.sendMessage(plugin.color(PREFIX + city + ": " + color + result.text));
    });
}

plugin.onEvent("PlayerJoinEvent", function (event) {
    if (!config.welcomeOnJoin) {
        return;
    }

    var player = event.getPlayer();

    service.lookup(config.defaultCity, function (result) {
        if (player.isOnline()) {
            var color = result.ok ? "&f" : "&c";
            player.sendMessage(plugin.color(PREFIX + "Weather in " + config.defaultCity + ": " + color + result.text));
        }
    });
});

plugin.onCommand("getweather", function (cmd) {
    var city = cmd.args.join(" ").trim();

    if (city === "") {
        return false; // shows the usage below
    }

    if (!service.isCached(city)) {
        cmd.sender.sendMessage(plugin.color("&7Looking up the weather in " + city + "..."));
    }

    tellWeather(city, cmd.sender);

    return true;
}, {
    description: "Shows the current weather of a city",
    usage: "/getweather <city>",

    tabComplete: function (cmd) {
        var typed = cmd.args.join(" ").toLowerCase();
        var suggestions = [config.defaultCity].concat(service.recentCities());
        return suggestions.filter(function (city, index) {
            return suggestions.indexOf(city) === index && city.toLowerCase().indexOf(typed) === 0;
        });
    }
});

plugin.onEnable(function () {
    // re-read the config on every (re)load so edits apply after /js reloadscript simpleweather
    config = configLib.loadConfig(plugin);
    service = createService();
    plugin.logger.info("Weather script loaded (default city: " + config.defaultCity + ")");
});

plugin.onDisable(function () {
    plugin.logger.info("Weather script unloaded");
});
