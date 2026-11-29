// [TRACE: ROADMAP.md]
/** Customization — body paint metalness and roughness. */

import { bodyPaint } from '../rav4/materials.js';

export function setPaint(colorHex, metalness = 0.9, roughness = 0.15) {
    bodyPaint.color.setHex(colorHex);
    bodyPaint.metalness = metalness;
    bodyPaint.roughness = roughness;
}
