import { describe, expect, it } from "vitest";

import { DEFAULT_PHYSICS, TICKS_PER_SECOND } from "../../src/constants";
import { integrateParticle, spawnParticles } from "../../src/physics/spawn";
import type { Particle } from "../../src/types";
import { parseConfettiOptions } from "../../src/utils/validation";

function pieceWithTicks(ticks: number): Particle {
	const [piece] = spawnParticles(parseConfettiOptions({ particleCount: 1, ticks }));
	return piece as Particle;
}

/** Runs one second of simulation at the given refresh rate. */
function runOneSecond(piece: Particle, hz: number): void {
	for (let frame = 0; frame < hz; frame++) {
		integrateParticle(piece, 1 / hz, DEFAULT_PHYSICS, false, 0);
	}
}

describe("piece lifetime", () => {
	it("lasts the same time at 60 Hz and 120 Hz", () => {
		const at60 = pieceWithTicks(200);
		const at120 = pieceWithTicks(200);

		runOneSecond(at60, 60);
		runOneSecond(at120, 120);

		expect(at60.ticks).toBeCloseTo(200 - TICKS_PER_SECOND, 5);
		expect(at120.ticks).toBeCloseTo(at60.ticks, 5);
	});

	it("keeps trail arrays bounded and reuses them", () => {
		const piece = pieceWithTicks(200);
		const trailX = piece.trailX;
		for (let frame = 0; frame < 20; frame++) {
			integrateParticle(piece, 1 / 60, DEFAULT_PHYSICS, true, 4);
		}
		expect(piece.trailX).toBe(trailX);
		expect(piece.trailX.length).toBe(4);
		expect(piece.trailY.length).toBe(4);
	});
});
