import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import financeData from './vite-plugin-finance-data.mjs';

export default defineConfig({
  plugins: [financeData(), react()],
});
