/**
 * HydroTwinKit 可复用三维能力入口。
 *
 * 外部 Vue 3 项目可直接引入组件或注册插件：
 *   import { HydroTwinViewer, HydroTwinPlugin } from 'hydro-twinkit'
 *   app.use(HydroTwinPlugin)
 *   <HydroTwinViewer :scenario="myScenario" @select="onSelect" />
 *
 * 亦可直接实例化 TwinEngine 用于原生 JS / 其他框架。
 */
import HydroTwinViewer from './components/HydroTwinViewer.vue';
import { TwinEngine } from './TwinEngine.js';
import { createDemoScenario, createSimulationState } from '../domain/index.js';

export { HydroTwinViewer, TwinEngine, createDemoScenario, createSimulationState };
export { SceneRuntime } from './core/SceneRuntime.js';
export { LayerRegistry } from './core/LayerRegistry.js';
export { SceneInteractions } from './core/Interactions.js';
export { GlbAssetLoader } from './loaders/GlbAssetLoader.js';
export {
  validateFacility, validatePipeline, validateDomainData, buildEntityIndex
} from '../domain/schemas.js';
export { createStructures } from './builders/structures.js';
export { createPipeNetwork } from './builders/pipelines.js';

export const HydroTwinPlugin = {
  install(app, options = {}) {
    app.component(options.componentName || 'HydroTwinViewer', HydroTwinViewer);
  }
};

export default HydroTwinPlugin;
