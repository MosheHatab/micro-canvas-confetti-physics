import { UNMOUNT_DEBOUNCE_MS } from "../constants";
import { shouldDisableAnimation } from "./reduced-motion";
import { getDevicePixelRatio, resizeCanvasToDisplay } from "./resize";

/** Options for mounting the fullscreen confetti canvas. */
export interface CanvasManagerOptions {
	readonly zIndex: number;
	/** Called with the new CSS viewport after the window is resized. */
	readonly onResize?: (width: number, height: number) => void;
}

/** Manages the fixed overlay canvas lifecycle, resize, and cleanup. */
export class CanvasManager {
	private canvas: HTMLCanvasElement | null = null;
	private ctx: CanvasRenderingContext2D | null = null;
	private unmountTimer: ReturnType<typeof setTimeout> | null = null;
	private zIndex: number;
	private readonly onResize: ((width: number, height: number) => void) | undefined;
	private readonly handleResize = (): void => {
		this.resize();
		if (typeof window !== "undefined") {
			this.onResize?.(window.innerWidth, window.innerHeight);
		}
	};

	public constructor(options: CanvasManagerOptions) {
		this.zIndex = options.zIndex;
		this.onResize = options.onResize;
	}

	/**
	 * Creates or returns the existing fullscreen canvas and 2D context.
	 * `zIndex` applies the latest burst's stacking order to the canvas.
	 */
	public mount(zIndex: number = this.zIndex): {
		canvas: HTMLCanvasElement;
		ctx: CanvasRenderingContext2D;
	} {
		if (typeof document === "undefined") {
			throw new Error("Canvas cannot be mounted outside a browser environment.");
		}

		this.cancelUnmount();
		this.zIndex = zIndex;

		if (this.canvas !== null && this.ctx !== null) {
			this.canvas.style.zIndex = String(zIndex);
			return { canvas: this.canvas, ctx: this.ctx };
		}

		const canvas = document.createElement("canvas");
		canvas.setAttribute("aria-hidden", "true");
		canvas.style.position = "fixed";
		canvas.style.inset = "0";
		canvas.style.width = "100%";
		canvas.style.height = "100%";
		canvas.style.pointerEvents = "none";
		canvas.style.zIndex = String(this.zIndex);

		const ctx = canvas.getContext("2d");
		if (ctx === null) {
			throw new Error("Canvas 2D context is not available in this environment.");
		}

		document.body.appendChild(canvas);
		this.canvas = canvas;
		this.ctx = ctx;

		this.resize();
		this.attachResizeListeners();

		return { canvas, ctx };
	}

	/** Returns the mounted canvas and context, or null when not mounted. */
	public getContext(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
		if (this.canvas === null || this.ctx === null) return null;
		return { canvas: this.canvas, ctx: this.ctx };
	}

	/** Syncs canvas size with the current viewport and device pixel ratio. */
	public resize(): void {
		if (this.canvas === null || this.ctx === null) return;
		if (typeof window === "undefined") return;

		resizeCanvasToDisplay(this.canvas, this.ctx, {
			cssWidth: window.innerWidth,
			cssHeight: window.innerHeight,
			dpr: getDevicePixelRatio(),
		});
	}

	/** Removes the canvas after a short delay once animation finishes. */
	public scheduleUnmount(): void {
		this.cancelUnmount();
		this.unmountTimer = setTimeout(() => {
			this.destroy();
		}, UNMOUNT_DEBOUNCE_MS);
	}

	/** Cancels a pending delayed unmount. */
	public cancelUnmount(): void {
		if (this.unmountTimer !== null) {
			clearTimeout(this.unmountTimer);
			this.unmountTimer = null;
		}
	}

	/** Disconnects observers and removes the canvas from the DOM. */
	public destroy(): void {
		this.cancelUnmount();
		this.detachResizeListeners();
		if (this.canvas !== null) {
			this.canvas.remove();
			this.canvas = null;
			this.ctx = null;
		}
	}

	/**
	 * The canvas covers the viewport, so it follows window size (not body
	 * size, which misses height changes): window resize plus visualViewport
	 * for mobile URL-bar and pinch changes.
	 */
	private attachResizeListeners(): void {
		if (typeof window === "undefined") return;
		window.addEventListener("resize", this.handleResize);
		window.visualViewport?.addEventListener("resize", this.handleResize);
	}

	private detachResizeListeners(): void {
		if (typeof window === "undefined") return;
		window.removeEventListener("resize", this.handleResize);
		window.visualViewport?.removeEventListener("resize", this.handleResize);
	}
}

/** Returns false when reduced-motion or SSR prevents running animation. */
export function canRunAnimation(disableForReducedMotion: boolean): boolean {
	return !shouldDisableAnimation(disableForReducedMotion);
}
