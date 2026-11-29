// [TRACE: ARCHITECTURE.md]
/**
 * 2012 Toyota RAV4 V6 Limited (XA30) body assembly.
 *
 * Part tree under bodyGroup (every node named, every panel a separate mesh):
 *   lowerBody   innerShell, frontBumper, flank_L/R (fender, rocker, quarter,
 *               arch lips), rearBumper, hood, cowl, wheelWells
 *   greenhouse  A/B/D pillars, windshield, quarter glass, roofBand, roof, spoiler
 *   frontDoor_L/R, rearDoor_L/R, tailgate   hinge pivots (closures.js)
 *   exteriorLights, fascia, limitedRoofRack
 * Geometry source of truth: spec.js. Surface engine: skin.js.
 */

import { buildLowerBody } from './lowerBody.js';
import { buildGreenhouse } from './greenhouse.js';
import { buildClosures } from './closures.js';
import { buildExteriorLights } from './lights.js';
import { buildFascia } from './fascia.js';
import { buildRoofRack } from './limitedTrim.js';
import { TAILPIPE_LOCAL } from './spec.js';

export { spareTireCoverObj } from './closures.js';
export { roofRackObj } from './limitedTrim.js';

export function buildBody(bodyGroup) {
    buildLowerBody(bodyGroup);
    buildGreenhouse(bodyGroup);
    buildClosures(bodyGroup);
    buildExteriorLights(bodyGroup);
    buildFascia(bodyGroup);
    buildRoofRack(bodyGroup);
}

/** World position midway between the twin tailpipes. */
export function getTailpipeWorldPosition(bodyGroup) {
    return new THREE.Vector3(TAILPIPE_LOCAL.x, TAILPIPE_LOCAL.y, 0)
        .applyMatrix4(bodyGroup.matrixWorld);
}
