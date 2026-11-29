// [TRACE: ROADMAP.md]
/**
 * 2012 RAV4 Limited cabin (left-hand drive, Ash two-tone). Orchestrates the
 * cabin/ modules; door-card dressing is built with each door in closures.js.
 */

import { buildDashboard } from './cabin/dashboard.js';
import { buildCluster, updateGauges } from './cabin/gauges.js';
import { buildSteering, setSteeringAngle } from './cabin/steering.js';
import { buildSeats } from './cabin/seats.js';
import { buildConsole } from './cabin/console.js';
import { buildCabinShell } from './cabin/cabinShell.js';
import { DRIVER_EYE } from './cabin/layout.js';

export { DRIVER_EYE };

export function buildInterior(bodyGroup) {
    const cabin = new THREE.Group();
    cabin.name = 'cabinInterior';
    // NOTE: added before children so lookAt() aims in the (identity) body frame.
    bodyGroup.add(cabin);
    buildCabinShell(cabin);
    buildDashboard(cabin);
    buildCluster(cabin);
    buildSteering(cabin);
    buildConsole(cabin);
    buildSeats(cabin);
    return cabin;
}

export function updateSteeringWheel(bodyGroup, visualSteer) {
    const cabin = bodyGroup.getObjectByName('cabinInterior');
    if (cabin) setSteeringAngle(cabin, visualSteer);
}

/** Live Optitron needles: road speed (km/h) and rpm / 6500 as the HUD uses. */
export function updateCabinGauges(speedKmh, rpmRatio) {
    updateGauges(speedKmh, rpmRatio);
}
