// [TRACE: ROADMAP.md]
/** Customization — window glass opacity. */

import { glassMat } from '../rav4/materials.js';

export function setWindowTint(opacity) {
    glassMat.opacity = opacity;
}
