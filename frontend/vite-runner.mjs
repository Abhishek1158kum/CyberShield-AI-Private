import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const local = fileURLToPath(new URL('./node_modules/vite/bin/vite.js', import.meta.url));
const shared = fileURLToPath(new URL('../../frontend/node_modules/vite/bin/vite.js', import.meta.url));
const cli = existsSync(local) ? local : shared;
if (!existsSync(cli)) {
  console.error('Vite is missing. Run npm install in cyber-shield/frontend.');
  process.exit(1);
}
const child = spawn(process.execPath, [cli, ...process.argv.slice(2)], {stdio: 'inherit'});
child.on('exit', code => process.exit(code ?? 1));
