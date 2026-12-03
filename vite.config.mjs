import { defineConfig } from 'vite';
import scoreApiPlugin from './server/score-api.mjs';

export default defineConfig({
  plugins: [scoreApiPlugin()]
});
