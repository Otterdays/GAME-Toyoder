// [TRACE: ARCHITECTURE.md]
/**
 * RAV4 underglow mounting points, derived from the body spec so the kit tracks
 * any change to the sill, arches or bumper faces.
 */

import { AXLE_F, AXLE_R, ARCH_R, SILL_Y, lowerSection } from './spec.js';

const ARCH_CLEAR = 0.09;
const SILL_TUCK = 0.11;
const STRIP_DROP = -0.004;
const BUMPER_TUCK = 0.14;

export function buildRav4UnderglowLayout() {
    const sec = lowerSection(SILL_Y);
    const stripY = SILL_Y - STRIP_DROP;
    const sideZ = sec.hw - SILL_TUCK;
    const sideFrom = AXLE_R + ARCH_R + ARCH_CLEAR;
    const sideTo = AXLE_F - ARCH_R - ARCH_CLEAR;
    const frontX = sec.xF - BUMPER_TUCK;
    const rearX = sec.xR + BUMPER_TUCK;
    const frontZ = sec.hw - sec.rF - 0.04;
    const rearZ = sec.hw - sec.rR - 0.12;
    return {
        footprint: {
            cx: (sec.xF + sec.xR) / 2,
            halfLength: (sec.xF - sec.xR) / 2,
            halfWidth: sec.hw,
            radius: Math.min(sec.rF, 0.4)
        },
        falloff: 0.42,
        spread: 1.5,
        groundY: 0.004,
        stripRadius: 0.009,
        strips: [
            { from: [sideFrom, stripY, sideZ], to: [sideTo, stripY, sideZ] },
            { from: [sideFrom, stripY, -sideZ], to: [sideTo, stripY, -sideZ] },
            { from: [frontX, stripY, -frontZ], to: [frontX, stripY, frontZ] },
            { from: [rearX, stripY, -rearZ], to: [rearX, stripY, rearZ] }
        ],
        lights: [{ pos: [(sec.xF + sec.xR) / 2, 0.2, 0], distance: 4.5, decay: 1.5 }]
    };
}
