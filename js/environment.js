// [TRACE: ROADMAP.md]
/**
 * World & Environment Facade
 * Stable import path re-exporting chunk streaming, AI traffic, sky, and garage showroom.
 */

export {
    cones,
    updateEnvironment,
    checkCollisions,
    updateCones,
    setWorldDetail,
    clearAllEnvironment as clearChunksAndCones
} from './world/chunkManager.js';

export { setBackdropReach } from './world/backdrop.js';

export { bulbMat } from './world/materials.js';
export { initTraffic, updateTraffic, clearTraffic } from './world/traffic.js';
export { setShowroomVisible, updateSky } from './world/skyAndGarage.js';

import { clearAllEnvironment as clearChunks } from './world/chunkManager.js';
import { clearTraffic } from './world/traffic.js';

export function clearAllEnvironment() {
    clearChunks();
    clearTraffic();
}
