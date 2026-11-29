// [TRACE: ROADMAP.md]
/**
 * Closure hinge pivots, open/close toggles, and smooth hinge animation.
 * Geometry is attached by closures.js; pivots sit on the real hinge lines.
 */

export const doorPivotL = new THREE.Group();
export const doorPivotR = new THREE.Group();
export const doorPivotB = new THREE.Group();
/** Rear side doors hinge on the B-pillar line. */
export const rearDoorPivotL = new THREE.Group();
export const rearDoorPivotR = new THREE.Group();

export let doorStateL = { open: false, currentAngle: 0, targetAngle: 0 };
export let doorStateR = { open: false, currentAngle: 0, targetAngle: 0 };
export let doorStateB = { open: false, currentAngle: 0, targetAngle: 0 };
export let doorStateRL = { open: false, currentAngle: 0, targetAngle: 0 };
export let doorStateRR = { open: false, currentAngle: 0, targetAngle: 0 };

const FRONT_OPEN = Math.PI / 3.2;
// NOTE: rear doors stop earlier (~67°) so they clear the rear wheel arch.
const REAR_OPEN = Math.PI / 2.7;
// NOTE: the back door hinges at -Z, which is the vehicle's LEFT in this
// right-handed frame (it was labelled "passenger side" before the frame fix).
// TODO: confirm the US XA30 hinge side from a primary source; if it is the
// passenger side, mirror the tailgate content about z = 0.
// Left-side doors (-Z) open with negative yaw; right-side (+Z) with positive.
const BACK_OPEN = -Math.PI / 2.2;

export function toggleLeftDoor() {
    doorStateL.open = !doorStateL.open;
    doorStateL.targetAngle = doorStateL.open ? -FRONT_OPEN : 0;
}

export function toggleRightDoor() {
    doorStateR.open = !doorStateR.open;
    doorStateR.targetAngle = doorStateR.open ? FRONT_OPEN : 0;
}

export function toggleRearLeftDoor() {
    doorStateRL.open = !doorStateRL.open;
    doorStateRL.targetAngle = doorStateRL.open ? -REAR_OPEN : 0;
}

export function toggleRearRightDoor() {
    doorStateRR.open = !doorStateRR.open;
    doorStateRR.targetAngle = doorStateRR.open ? REAR_OPEN : 0;
}

export function toggleBackDoor() {
    doorStateB.open = !doorStateB.open;
    doorStateB.targetAngle = doorStateB.open ? BACK_OPEN : 0;
}

export function closeAllDoors() {
    [doorStateL, doorStateR, doorStateB, doorStateRL, doorStateRR].forEach(state => {
        state.open = false;
        state.targetAngle = 0;
    });
}

export function animateDoors(dt) {
    const k = Math.min(1, dt * 8.0);
    const lerpDoor = (state, pivot) => {
        state.currentAngle = THREE.MathUtils.lerp(state.currentAngle, state.targetAngle, k);
        pivot.rotation.y = state.currentAngle;
    };
    lerpDoor(doorStateL, doorPivotL);
    lerpDoor(doorStateR, doorPivotR);
    lerpDoor(doorStateB, doorPivotB);
    lerpDoor(doorStateRL, rearDoorPivotL);
    lerpDoor(doorStateRR, rearDoorPivotR);
}
