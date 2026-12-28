import { markRaw } from 'vue';
import OperationDashboard from './OperationDashboard.vue';

/**
 * 页面注册表：nav id → Vue 视图组件。
 * 二创新增业务页面时：在 config/site.config.js 中启用导航，并在此注册对应视图即可，
 * 无需修改 App.vue 外壳代码。
 */
export const VIEW_REGISTRY = {
  operation: markRaw(OperationDashboard)
};

export function resolveView(navId) {
  return VIEW_REGISTRY[navId] || null;
}
