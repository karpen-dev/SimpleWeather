// Copies src/ to dist/. With --out <folder> the result is also copied into that folder
// (your server's plugins/JsToBukkit directory), then run /js reload in game.
//   npm run build
//   npm run deploy -- ../server/plugins/JsToBukkit
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');

fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(path.join(root, 'src'), dist, { recursive: true });
console.log('Built ' + path.relative(process.cwd(), dist));

const outIndex = process.argv.indexOf('--out');
if (outIndex >= 0) {
    const out = process.argv[outIndex + 1];

    if (!out) {
        console.error('--out needs a folder, e.g. npm run deploy -- ../server/plugins/JsToBukkit');
        process.exit(1);
    }

    fs.cpSync(dist, path.resolve(out), { recursive: true });
    console.log('Copied to ' + path.resolve(out));
}
