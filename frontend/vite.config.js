import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const local = fileURLToPath(new URL('./node_modules/', import.meta.url));
const shared = fileURLToPath(new URL('../../frontend/node_modules/', import.meta.url));
const modules = existsSync(resolve(local,'react/package.json')) ? local : shared;
if (process.env.VITE_API_ORIGIN) {
  const origin = new URL(process.env.VITE_API_ORIGIN);
  if (origin.protocol !== 'https:' || origin.origin !== process.env.VITE_API_ORIGIN.replace(/\/$/, '')) {
    throw new Error('VITE_API_ORIGIN must be an HTTPS origin without a path.');
  }
}
export default {
  resolve: {alias: {'motion/react': resolve(modules,'motion/dist/es/react.mjs'), react: resolve(modules,'react'), 'react-dom': resolve(modules,'react-dom'), 'lucide-react': resolve(modules,'lucide-react/dist/esm/lucide-react.js'), '@supabase/supabase-js': resolve(modules,'@supabase/supabase-js/dist/index.mjs')}},
  build: {rollupOptions: {output: {manualChunks(id) {
    if (id.includes('/@supabase/')) return 'supabase';
  }}}},
  cacheDir: resolve(local, '.vite'),
  server: {fs: {allow: [fileURLToPath(new URL('./', import.meta.url)), modules]}, proxy: {'/api': 'http://127.0.0.1:8780'}},
  preview: {proxy: {'/api': 'http://127.0.0.1:8780'}},
};


