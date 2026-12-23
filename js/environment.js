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

export { bulbMat, setRoadWetness } from './world/materials.js';
export {
    initTraffic, updateTraffic, clearTraffic, getTrafficSnapshot, MIN_LANE_GAP_M
} from './world/traffic.js';
export { setShowroomVisible, updateSky } from './world/skyAndGarage.js';

import { clearAllEnvironment as clearChunks } from './world/chunkManager.js';
import { clearTraffic } from './world/traffic.js';

export function clearAllEnvironment() {
    clearChunks();
    clearTraffic();
}
