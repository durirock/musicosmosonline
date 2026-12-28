import fs from 'fs';
const s = fs.readFileSync(process.argv[2], 'utf8');
const f = new Function(s + '\n;return { VIDEOS, AUTOR };');
console.log(JSON.stringify(f()));
