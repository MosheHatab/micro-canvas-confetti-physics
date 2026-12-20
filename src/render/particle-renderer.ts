import { HEATMAP_COLOR_STEPS, HEATMAP_MAX_SPEED, TRAIL_MAX_ALPHA } from "../constants";
import { computeSkewX, computeWobbleScale } from "../physics/wobble";
import type { Particle, PhysicsConfig } from "../types";

const FULL_CIRCLE = Math.PI * 2;
const HALF = 0.5;
const HEAT_HUE_COLD = 220;
const HEAT_LIGHTNESS_BASE = 45;
const HEAT_LIGHTNESS_RANGE = 20;

/** Debug heat-map colors, computed once instead of a new string per piece per frame. */
const HEAT_COLORS: readonly string[] = Array.from({ length: HEATMAP_COLOR_STEPS }, (_, step) => {
	const t = step / (HEATMAP_COLOR_STEPS - 1);
	return `hsl(${HEAT_HUE_COLD - t * HEAT_HUE_COLD}, 90%, ${HEAT_LIGHTNESS_BASE + t * HEAT_LIGHTNESS_RANGE}%)`;
});

function heatColor(particle: Particle): string {
	const speed = Math.sqrt(particle.vx * particle.vx + particle.vy * particle.vy);
	const t = Math.min(1, speed / HEATMAP_MAX_SPEED);
	return HEAT_COLORS[Math.round(t * (HEATMAP_COLOR_STEPS - 1))] as string;
}

/**
 * Draws one piece at (x, y). The whole transform (DPR, translate, rotate,
 * wobble scale/skew) is set as one matrix, which avoids save()/restore() and
 * three separate transform calls per piece.
 */
function drawShapeAt(
	ctx: CanvasRenderingContext2D,
	particle: Particle,
	x: number,
	y: number,
	config: PhysicsConfig,
	alpha: number,
	color: string,
	dpr: number,
): void {
	const scaleX = computeWobbleScale(particle.wobblePhase, config.minFlatness);
	const skewX = computeSkewX(particle.wobblePhase, config.skewFactor);
	const cos = Math.cos(particle.rotation);
	const sin = Math.sin(particle.rotation);

	// dpr * translate(x, y) * rotate(rotation) * transform(scaleX, skewX, 0, 1, 0, 0)
	ctx.setTransform(
		dpr * (cos * scaleX - sin * skewX),
		dpr * (sin * scaleX + cos * skewX),
		dpr * -sin,
		dpr * cos,
		dpr * x,
		dpr * y,
	);
	ctx.globalAlpha = alpha;
	ctx.fillStyle = color;

	if (particle.shape === "circle") {
		ctx.beginPath();
		ctx.ellipse(0, 0, particle.width * HALF, particle.height * HALF, 0, 0, FULL_CIRCLE);
		ctx.fill();
	} else {
		ctx.fillRect(-particle.width * HALF, -particle.height * HALF, particle.width, particle.height);
	}
}

/** Draws one piece, including its motion trail when enabled. */
export function drawParticle(
	ctx: CanvasRenderingContext2D,
	particle: Particle,
	config: PhysicsConfig,
	trails: boolean,
	dpr: number,
	color: string = particle.color,
): void {
	const trailLength = particle.trailX.length;
	if (trails && trailLength > 1) {
		for (let i = 0; i < trailLength - 1; i++) {
			const trailAlpha = particle.opacity * ((i + 1) / trailLength) * TRAIL_MAX_ALPHA;
			drawShapeAt(
				ctx,
				particle,
				particle.trailX[i] as number,
				particle.trailY[i] as number,
				config,
				trailAlpha,
				color,
				dpr,
			);
		}
	}
	drawShapeAt(ctx, particle, particle.x, particle.y, config, particle.opacity, color, dpr);
}

/** Restores the plain DPR transform and full opacity after a batch of pieces. */
export function resetDrawState(ctx: CanvasRenderingContext2D, dpr: number): void {
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.globalAlpha = 1;
}

/** Draws every piece in the array. */
export function drawParticles(
	ctx: CanvasRenderingContext2D,
	particles: readonly Particle[],
	config: PhysicsConfig,
	trails: boolean,
	dpr: number,
): void {
	for (let i = 0; i < particles.length; i++) {
		drawParticle(ctx, particles[i] as Particle, config, trails, dpr);
	}
	resetDrawState(ctx, dpr);
}

/** Debug view that colors pieces by current speed. */
export function drawParticlesHeatmap(
	ctx: CanvasRenderingContext2D,
	particles: readonly Particle[],
	config: PhysicsConfig,
	dpr: number,
): void {
	for (let i = 0; i < particles.length; i++) {
		const particle = particles[i] as Particle;
		drawParticle(ctx, particle, config, false, dpr, heatColor(particle));
	}
	resetDrawState(ctx, dpr);
}
