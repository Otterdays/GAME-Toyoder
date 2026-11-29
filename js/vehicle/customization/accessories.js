// [TRACE: ROADMAP.md]
/** Customization — spare tire cover and roof rack visibility. */

import { spareTireCoverObj, roofRackObj } from '../rav4/body.js';

export function toggleAccessories(spareTireVisible, roofRackVisible) {
    if (spareTireCoverObj) spareTireCoverObj.visible = spareTireVisible;
    if (roofRackObj) roofRackObj.visible = roofRackVisible;
}
