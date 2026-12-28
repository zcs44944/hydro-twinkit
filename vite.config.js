import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// 使用相对路径，既可本地直接打开 dist，也可部署在 GitHub Pages 任意仓库子路径下
export default defineConfig({
  plugins: [vue()],
  base: './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          vue: ['vue']
        }
      }
    }
  },
  server: {
    port: 5173
  }
});
