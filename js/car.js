// [TRACE: car.js]
/**
 * Vehicle facade — re-exports RAV4 modules for stable import paths.
 * Import from here in main.js and ui.js; implementation lives in vehicle/.
 */

export {
    carGroup,
    bodyGroup,
    bodyPaint,
    headlightMat,
    taillightMat,
    wheelFL, wheelFR, wheelRL, wheelRR,
    activeWheelStyle,
    WHEEL_STYLE_NAMES,
    doorStateL, doorStateR, doorStateB, doorStateRL, doorStateRR,
    buildCar,
    animateDoors,
    toggleLeftDoor,
    toggleRightDoor,
    toggleBackDoor,
    toggleRearLeftDoor,
    toggleRearRightDoor,
    closeAllDoors,
    setWheelStyle,
    spinWheels,
    steerFrontWheels,
    updateHazards,
    getTailpipeWorldPosition,
    updateSteeringWheel,
    updateCabinGauges,
    DRIVER_EYE
} from './vehicle/rav4/buildRav4.js';

export { setPaint } from './vehicle/customization/paint.js';
export { setWindowTint } from './vehicle/customization/tint.js';
export { toggleAccessories } from './vehicle/customization/accessories.js';
export {
    UNDERGLOW_COLORS,
    UNDERGLOW_MODES,
    activeUnderglowIndex,
    activeUnderglowMode,
    setUnderglow,
    setUnderglowMode,
    updateUnderglow
} from './vehicle/customization/underglow/index.js';

import { bodyGroup } from './vehicle/rav4/buildRav4.js';
import { setSuspension as applySuspension } from './vehicle/customization/suspension.js';

export function setSuspension(heightOffset) {
    applySuspension(bodyGroup, heightOffset);
}
