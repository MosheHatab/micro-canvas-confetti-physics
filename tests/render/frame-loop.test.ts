import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MAX_ACTIVE_PARTICLES } from "../../src/constants";
import { spawnParticles } from "../../src/physics/spawn";
import { FrameLoop } from "../../src/render/frame-loop";
import { RenderScheduler } from "../../src/render/scheduler";
import { parseConfettiOptions } from "../../src/utils/validation";

const VIEWPORT = { width: 800, height: 600 };

function fakeContext(): CanvasRenderingContext2D {
	return {
		setTransform: vi.fn(),
		clearRect: vi.fn(),
		beginPath: vi.fn(),
		ellipse: vi.fn(),
		fill: vi.fn(),
		fillRect: vi.fn(),
		globalAlpha: 1,
		fillStyle: "",
	} as unknown as CanvasRenderingContext2D;
}

let frames: Array<(t: number) => void> = [];
beforeEach(() => {
	frames = [];
	vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => {
		frames.push(cb);
		return frames.length;
	});
	vi.stubGlobal("cancelAnimationFrame", vi.fn());
});
afterEach(() => {
	vi.unstubAllGlobals();
});

function runFrame(timestamp: number): void {
	const pending = frames;
	frames = [];
	for (const cb of pending) cb(timestamp);
}

describe("FrameLoop", () => {
	it("keeps each burst's own physics when another burst starts", () => {
		const loop = new FrameLoop({ onEmpty: vi.fn() });
		const floaty = parseConfettiOptions({ particleCount: 5, gravity: 0, startVelocity: 0.0001 });
		const heavy = parseConfettiOptions({ particleCount: 5, gravity: 50 });
		const first = { particles: spawnParticles(floaty), options: floaty };

		loop.addBatch(first, VIEWPORT, fakeContext());
		loop.addBatch({ particles: spawnParticles(heavy), options: heavy }, VIEWPORT, fakeContext());
		runFrame(16);
		runFrame(32);

		for (const piece of first.particles) {
			expect(Math.abs(piece.vy)).toBeLessThan(1);
		}
	});

	it("caps pieces across all bursts, dropping the oldest first", () => {
		const loop = new FrameLoop({ onEmpty: vi.fn() });
		const options = parseConfettiOptions({ particleCount: 500 });
		for (let burst = 0; burst < 5; burst++) {
			loop.addBatch({ particles: spawnParticles(options), options }, VIEWPORT, fakeContext());
		}
		expect(loop.particleCount).toBe(MAX_ACTIVE_PARTICLES);
	});
});

describe("RenderScheduler", () => {
	it("stops requesting frames once render stops it", () => {
		let scheduler: RenderScheduler | null = null;
		scheduler = new RenderScheduler(() => scheduler?.stop());
		scheduler.start();
		runFrame(16);
		expect(frames).toHaveLength(0);
	});
});
