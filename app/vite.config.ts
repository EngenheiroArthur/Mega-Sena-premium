import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
// Com servidor (VITE_SERVIDOR ou VITE_API_URL), o motor e os filtros não entram no pacote do app.
const comServidor = !!(process.env.VITE_SERVIDOR || process.env.VITE_API_URL);
export default defineConfig({
  base: './', plugins: [react()], worker: { format: 'es' }, server: { port: 5173 },
  resolve: { alias: { '#motor': fileURLToPath(new URL(comServidor ? './src/motor-vazio.ts' : './src/motor-local.ts', import.meta.url)) } },
});
