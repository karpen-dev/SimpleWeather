// Copies dist/ into your server's plugins/JsToBukkit folder:
//   npm run deploy -- ../server/plugins/JsToBukkit
const fs = require('node:fs');
const path = require('node:path');

const out = process.argv[2];
if (!out) {
    console.error('Usage: npm run deploy -- <plugins/JsToBukkit folder>');
    process.exit(1);
}

const dist = path.resolve(__dirname, '..', 'dist');
if (!fs.existsSync(dist)) {
    console.error('dist/ not found, run "npm run build" first');
    process.exit(1);
}

fs.cpSync(dist, path.resolve(out), { recursive: true });
console.log('Copied dist/ to ' + path.resolve(out));
