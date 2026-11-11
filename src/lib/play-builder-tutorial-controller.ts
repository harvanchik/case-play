/** Temporary tutorial state is isolated from history/drafts and restored exactly once. */
export function createBuilderTutorialController<Snapshot>(adapter: {
	capture: () => Snapshot;
	suspend: () => void;
	restore: (snapshot: Snapshot) => void;
	cleanup: () => void;
}) {
	let session: { snapshot: Snapshot } | null = null;
	function finish() {
		const previous = session;
		if (!previous) return false;
		session = null;
		try {
			adapter.restore(previous.snapshot);
		} finally {
			adapter.cleanup();
		}
		return true;
	}
	function begin() {
		if (session) return false;
		session = { snapshot: adapter.capture() };
		try {
			adapter.suspend();
		} catch (error) {
			finish();
			throw error;
		}
		return true;
	}
	return { begin, finish, active: () => session !== null };
}
