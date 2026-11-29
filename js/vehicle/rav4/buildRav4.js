// [TRACE: ROADMAP.md]
/** RAV4 assembly — wires body, interior, wheels, lights into the scene. */

import { scene } from '../../engine.js';
import { bodyPaint } from './materials.js';
import { buildBody, getTailpipeWorldPosition } from './body.js';
import {
    buildInterior, updateSteeringWheel, updateCabinGauges, DRIVER_EYE
} from './interior.js';
import { mountWheels, wheelFL, wheelFR, wheelRL, wheelRR, setWheelStyle, spinWheels, steerFrontWheels, WHEEL_STYLE_NAMES, activeWheelStyle } from './wheels.js';
import { updateHazards, headlightMat, taillightMat } from './lights.js';
import { mountUnderglow } from '../customization/underglow/index.js';
import { buildRav4UnderglowLayout } from './underglowLayout.js';
import {
    animateDoors, toggleLeftDoor, toggleRightDoor, toggleBackDoor, closeAllDoors,
    toggleRearLeftDoor, toggleRearRightDoor,
    doorStateL, doorStateR, doorStateB, doorStateRL, doorStateRR
} from './doors.js';

export const carGroup = new THREE.Group();
export const bodyGroup = new THREE.Group();

export function buildCar() {
    buildBody(bodyGroup);
    buildInterior(bodyGroup);
    carGroup.add(bodyGroup);
    mountWheels(carGroup);
    mountUnderglow(carGroup, bodyGroup, buildRav4UnderglowLayout());

    carGroup.position.y = 0.01;
    scene.add(carGroup);

    return {
        carGroup,
        bodyGroup,
        wheelFL,
        wheelFR,
        wheelRL,
        wheelRR,
        headlightMat,
        taillightMat
    };
}

export {
    bodyPaint,
    headlightMat,
    taillightMat,
    wheelFL, wheelFR, wheelRL, wheelRR,
    activeWheelStyle, WHEEL_STYLE_NAMES,
    doorStateL, doorStateR, doorStateB, doorStateRL, doorStateRR,
    animateDoors,
    toggleLeftDoor, toggleRightDoor, toggleBackDoor, closeAllDoors,
    toggleRearLeftDoor, toggleRearRightDoor,
    setWheelStyle, spinWheels, steerFrontWheels,
    updateHazards,
    getTailpipeWorldPosition,
    updateSteeringWheel,
    updateCabinGauges,
    DRIVER_EYE
};
