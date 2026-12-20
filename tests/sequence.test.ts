import { afterEach, describe, expect, it, vi } from "vitest";

import { createSequenceRunner } from "../src/sequence";

afterEach(() => {
	vi.useRealTimers();
});

describe("sequence", () => {
	it("settles the promise when cancelled", async () => {
		vi.useFakeTimers();
		const burst = vi.fn(() => ({ reset: () => undefined, isActive: () => false }));
		const handle = createSequenceRunner(burst)([
			{ delay: 0, options: {} },
			{ delay: 1000, options: {} },
		]);

		vi.advanceTimersByTime(10);
		handle.cancel();
		vi.advanceTimersByTime(2000);

		await expect(handle.promise).resolves.toBeUndefined();
		expect(burst).toHaveBeenCalledTimes(1);
	});
});
