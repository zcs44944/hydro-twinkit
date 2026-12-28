import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

/**
 * 组件库构建配置：把 src/twin 打包成可被其他 Vue 3 项目引入的 ESM 产物。
 * vue / three 作为 peerDependencies 外置，避免宿主项目出现双实例。
 */
export default defineConfig({
  plugins: [vue()],
  build: {
    outDir: 'dist-lib',
    emptyOutDir: true,
    lib: {
      entry: 'src/twin/index.js',
      name: 'HydroTwinKit',
      formats: ['es'],
      fileName: () => 'hydro-twinkit.es.js'
    },
    rollupOptions: {
      external: ['vue', 'three', /^three\/addons\//]
    }
  }
});
