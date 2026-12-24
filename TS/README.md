## SimpleWeather - TypeScript version
See the README one folder up for installation and usage.

| Command | |
|---|---|
| `npm run build` | compile `src/` to ES5 CommonJS in `dist/` |
| `npm test` | build and run the unit tests |
| `npm run deploy -- <plugins/JsToBukkit>` | copy `dist/` to the server (after a build) |

The compiler target must stay ES5: the Rhino engine inside JsToBukkit has no classes, `async` or ES modules.
`import plugin = require("plugin")` is how TypeScript imports the JsToBukkit API.
