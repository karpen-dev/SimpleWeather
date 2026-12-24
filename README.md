## SimpleWeather plugin
Example plugin for [JsToBukkit](https://github.com/karpen-dev/JsToBukkit/), updated for the new JsToBukkit API.

Both are npm projects with the same layout: a small entry script (`simpleweather`) plus a `lib/` folder
(`config`, `weather`) that the entry script loads with `require('./lib/...')`. The weather logic in `lib/weather`
never touches Bukkit, so it is unit tested in plain Node (`npm test`).

### Install
1. Use the new JsToBukkit (it needs `plugin.httpGet`, `onEnable`/`onDisable` hooks and `require`).
2. In `JS/` or `TS/`:
   ```
   npm install
   npm test
   npm run build
   ```
3. Copy **everything inside `dist/`** (`simpleweather.js` and the `lib` folder) into `plugins/JsToBukkit/`,
   or let npm do it: `npm run deploy -- <your server>/plugins/JsToBukkit`
   (for TS the same command, after `npm run build`).
4. Start the server, or run `/js reload`.

### Use
- `/getweather <city>` - weather of a city, multi word names work (`/getweather New York`), with tab completion
- players get the weather of the default city when they join

On first start `plugins/JsToBukkit/SimpleWeather/config.json` is created:
```json
{
  "apiUrl": "https://api.karpen.jp/api/get/weather?city=",
  "defaultCity": "Tokyo",
  "welcomeOnJoin": true,
  "cacheSeconds": 600,
  "timeoutMs": 8000
}
```
After editing it run `/js reloadscript simpleweather`.
