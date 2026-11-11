/** Sport/framework-neutral save, autosave, and browser-draft lifecycle. */
export type SaveFeedback = 'idle' | 'saved' | 'failed';
export type BuilderDraft<Document> = { document: Document; updatedAt: number };
export type PersistenceState<Document> = {
	key: string;
	savedKey: string;
	feedback: SaveFeedback;
	busy: boolean;
	canSave: boolean;
	autoSaveEnabled: boolean;
	ownershipReady: boolean;
	interactionActive: boolean;
	inTutorial: boolean;
	restoring: boolean;
	draftEnabled: boolean;
	draftAllowed: boolean;
	draftRestoreAllowed: boolean;
	draftHydrated: boolean;
	draftKey: string;
	pendingDraft: BuilderDraft<Document> | null;
};
export type PersistenceClock = {
	now: () => number;
	set: (callback: () => void, delay: number) => unknown;
	clear: (handle: unknown) => void;
};
export function createPersistenceController<Document, Result>(adapter: {
	read: () => PersistenceState<Document>;
	write: (patch: Partial<Pick<PersistenceState<Document>, 'savedKey' | 'feedback' | 'draftHydrated' | 'pendingDraft' | 'restoring'>>) => void;
	snapshot: () => Document;
	key: (document: Document) => string;
	normalize: (value: unknown) => Document;
	storage: () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
	persist: (document: Document) => Promise<Result>;
	setSaving: (saving: boolean) => void;
	onSaving: () => void;
	onSaved: (result: Result) => void | Promise<void>;
	onError: (error: unknown) => void;
	applyDraft: (document: Document) => void;
	onRestored?: () => void;
	clock?: PersistenceClock;
	policy?: { autoSaveIdle?: number; autoSaveInterval?: number; draftDelay?: number; savingMinimum?: number };
}) {
	const clock = adapter.clock ?? { now: () => Date.now(), set: (fn, delay) => setTimeout(fn, delay), clear: handle => clearTimeout(handle as ReturnType<typeof setTimeout>) } satisfies PersistenceClock;
	const policy = { autoSaveIdle: 3000, autoSaveInterval: 15000, draftDelay: 500, savingMinimum: 1000, ...adapter.policy };
	let autoTimer: unknown = null, draftTimer: unknown = null, savingTimer: unknown = null;
	let releaseSaving: (() => void) | null = null;
	let lastAttempt = 0, saving = false, disposed = false;
	const dirty = (key = adapter.read().key, savedKey = adapter.read().savedKey) => key !== savedKey;
	function cancelAutoSave() { if (autoTimer !== null) clock.clear(autoTimer); autoTimer = null; }
	function cancelDraft() { if (draftTimer !== null) clock.clear(draftTimer); draftTimer = null; }
	function clearDraft() {
		cancelDraft();
		try { adapter.storage().removeItem(adapter.read().draftKey); } catch { /* Storage is optional. */ }
	}
	function reconcileFeedback() {
		if (adapter.read().feedback === 'saved' && dirty()) adapter.write({ feedback: 'idle' });
	}
	function scheduleDraft() {
		const state = adapter.read();
		if (disposed || !state.draftHydrated || !state.draftAllowed || !state.draftEnabled) return;
		cancelDraft();
		if (!dirty()) { clearDraft(); return; }
		const key = state.draftKey;
		draftTimer = clock.set(() => {
			draftTimer = null;
			const current = adapter.read();
			if (disposed || key !== current.draftKey || !current.draftHydrated || !current.draftAllowed || !current.draftEnabled) return;
			try { adapter.storage().setItem(key, JSON.stringify({ document: adapter.snapshot(), updatedAt: clock.now() })); } catch { /* Keep editing if storage is full/unavailable. */ }
		}, policy.draftDelay);
	}
	function hydrateDraft() {
		const state = adapter.read();
		let pending: BuilderDraft<Document> | null = null;
		if (state.draftRestoreAllowed) {
			try {
				const storage = adapter.storage(), raw = storage.getItem(state.draftKey);
				if (!state.draftEnabled) storage.removeItem(state.draftKey);
				else if (raw) {
					const stored = JSON.parse(raw), document = adapter.normalize(stored.document);
					if (adapter.key(document) !== state.key) pending = { document, updatedAt: typeof stored.updatedAt === 'number' ? stored.updatedAt : clock.now() };
					else storage.removeItem(state.draftKey);
				}
			} catch { clearDraft(); }
		}
		adapter.write({ pendingDraft: pending, restoring: pending !== null, draftHydrated: pending === null });
	}
	function restoreDraft() {
		const pending = adapter.read().pendingDraft;
		if (!pending) return;
		adapter.applyDraft(pending.document);
		adapter.write({ pendingDraft: null, restoring: false, draftHydrated: true });
		adapter.onRestored?.();
	}
	function discardDraft() { clearDraft(); adapter.write({ pendingDraft: null, restoring: false, draftHydrated: true }); }
	function waitForSavingMinimum(started: number) {
		return new Promise<void>(resolve => {
			releaseSaving = resolve;
			savingTimer = clock.set(() => { savingTimer = null; releaseSaving = null; resolve(); }, Math.max(0, policy.savingMinimum - (clock.now() - started)));
		});
	}
	async function save(): Promise<boolean> {
		const state = adapter.read();
		if (disposed || saving || state.busy || !state.canSave || !dirty()) return false;
		const document = structuredClone(adapter.snapshot()), savedKey = adapter.key(document);
		saving = true;
		lastAttempt = clock.now();
		const started = lastAttempt;
		adapter.setSaving(true);
		adapter.write({ feedback: 'idle' });
		adapter.onSaving();
		try {
			const result = await adapter.persist(document);
			if (disposed) return false;
			await waitForSavingMinimum(started);
			if (disposed) return false;
			adapter.write({ savedKey, feedback: 'saved' });
			clearDraft();
			await adapter.onSaved(result);
			return true;
		} catch (error) {
			if (disposed) return false;
			await waitForSavingMinimum(started);
			if (disposed) return false;
			adapter.write({ feedback: 'failed' });
			adapter.onError(error);
			return false;
		} finally {
			saving = false;
			if (!disposed) adapter.setSaving(false);
		}
	}
	const autoAllowed = () => {
		const state = adapter.read();
		return !disposed && state.autoSaveEnabled && dirty() && state.ownershipReady && !state.busy && !saving && !state.interactionActive && !state.inTutorial && !state.restoring;
	};
	function scheduleAutoSave() {
		cancelAutoSave();
		if (!autoAllowed()) return;
		const key = adapter.read().key;
		autoTimer = clock.set(() => { autoTimer = null; if (autoAllowed() && adapter.read().key === key) void save(); }, Math.max(policy.autoSaveIdle, policy.autoSaveInterval - (clock.now() - lastAttempt)));
	}
	function dispose() {
		disposed = true; cancelAutoSave(); cancelDraft();
		if (savingTimer !== null) clock.clear(savingTimer);
		savingTimer = null; releaseSaving?.(); releaseSaving = null;
	}
	return { dirty, reconcileFeedback, save, scheduleAutoSave, scheduleDraft, hydrateDraft, restoreDraft, discardDraft, clearDraft, cancelAutoSave, cancelDraft, dispose };
}
