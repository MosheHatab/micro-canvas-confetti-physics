import { MAX_ACTIVE_PARTICLES } from "../constants";
import { getDevicePixelRatio } from "../dom/resize";
import { cullDeadParticles, integrateParticles } from "../physics/spawn";
import type { Particle, ResolvedConfettiOptions, Viewport } from "../types";
import { computeDeltaSeconds } from "../utils/clamp";
import { drawParticles, drawParticlesHeatmap } from "./particle-renderer";
import { RenderScheduler } from "./scheduler";

/**
 * One burst's pieces with the options they were launched with. Each burst
 * keeps its own physics, trails, heat-map flag and origin, so a new burst
 * never changes how pieces already in flight move or are culled.
 */
export interface Batch {
	particles: Particle[];
	readonly options: ResolvedConfettiOptions;
}

/** Mutable simulation and render state for the active session. */
export interface EngineState {
	batches: Batch[];
	viewport: Viewport;
	lastTimestamp: number;
}

/** Callbacks fired when the loop finishes a frame or runs out of pieces. */
export interface FrameLoopCallbacks {
	readonly onEmpty: () => void;
	readonly onFrame?: (state: EngineState, frameMs: number) => void;
}

/** Runs integrate, cull, and draw on each animation frame. */
export class FrameLoop {
	private readonly scheduler: RenderScheduler;
	private state: EngineState | null = null;
	private readonly callbacks: FrameLoopCallbacks;
	private ctx: CanvasRenderingContext2D | null = null;

	public constructor(callbacks: FrameLoopCallbacks) {
		this.callbacks = callbacks;
		this.scheduler = new RenderScheduler((timestamp) => this.renderFrame(timestamp));
	}

	/** Exposes the underlying scheduler for timing metrics. */
	public get schedulerRef(): RenderScheduler {
		return this.scheduler;
	}

	/** Number of pieces currently in the simulation, across all bursts. */
	public get particleCount(): number {
		if (this.state === null) return 0;
		let total = 0;
		for (const batch of this.state.batches) total += batch.particles.length;
		return total;
	}

	/** Adds a burst, starting the loop when it is idle. */
	public addBatch(batch: Batch, viewport: Viewport, ctx: CanvasRenderingContext2D): void {
		if (this.state === null) {
			this.state = { batches: [], viewport, lastTimestamp: 0 };
		}
		this.ctx = ctx;
		this.state.viewport = viewport;
		this.state.batches.push(batch);
		this.enforceParticleCap();
		this.scheduler.start();
		this.scheduler.markDirty();
	}

	/** Stops the loop and clears state. */
	public stop(): void {
		this.scheduler.stop();
		this.state = null;
		this.ctx = null;
	}

	/** Returns true while pieces are still being simulated. */
	public isActive(): boolean {
		return this.particleCount > 0;
	}

	/** Updates viewport dimensions after a window resize. */
	public updateViewport(viewport: Viewport): void {
		if (this.state !== null) {
			this.state.viewport = viewport;
			this.scheduler.markDirty();
		}
	}

	/** Drops the oldest pieces when all bursts together exceed the global cap. */
	private enforceParticleCap(): void {
		if (this.state === null) return;
		let excess = this.particleCount - MAX_ACTIVE_PARTICLES;
		for (const batch of this.state.batches) {
			if (excess <= 0) break;
			const drop = Math.min(excess, batch.particles.length);
			batch.particles.splice(0, drop);
			excess -= drop;
		}
		this.removeFinishedBatches();
	}

	private removeFinishedBatches(): void {
		if (this.state === null) return;
		const batches = this.state.batches;
		for (let i = batches.length - 1; i >= 0; i--) {
			if ((batches[i] as Batch).particles.length === 0) {
				batches.splice(i, 1);
			}
		}
	}

	private renderFrame(timestamp: number): void {
		const state = this.state;
		const ctx = this.ctx;
		if (state === null || ctx === null) return;

		const dt = computeDeltaSeconds(state.lastTimestamp, timestamp);
		state.lastTimestamp = timestamp;
		const dpr = getDevicePixelRatio();

		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, state.viewport.width, state.viewport.height);

		for (const batch of state.batches) {
			const { options } = batch;
			integrateParticles(batch.particles, dt, options.physics, options.trails, options.trailLength);
			cullDeadParticles(batch.particles, state.viewport, options.origin.y);
			if (options.debugVelocityHeatmap) {
				drawParticlesHeatmap(ctx, batch.particles, options.physics, dpr);
			} else {
				drawParticles(ctx, batch.particles, options.physics, options.trails, dpr);
			}
		}
		this.removeFinishedBatches();

		this.callbacks.onFrame?.(state, this.scheduler.lastFrameMs);

		if (state.batches.length === 0) {
			this.scheduler.stop();
			this.state = null;
			this.callbacks.onEmpty();
		} else {
			this.scheduler.markDirty();
		}
	}
}
