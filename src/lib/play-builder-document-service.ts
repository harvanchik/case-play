type StoragePort = Pick<Storage, 'getItem' | 'setItem'>;
/** Browser ownership stays local; blocked storage never grants ownership. */
export function createEditTokenStore(adapter: { durable: () => StoragePort; session: () => StoragePort; key: string; sessionPrefix?: string }) {
	const prefix = adapter.sessionPrefix ?? 'play-builder-edit:';
	function all(): Record<string, string> {
		try {
			const parsed = JSON.parse(adapter.durable().getItem(adapter.key) ?? '{}');
			return parsed && typeof parsed === 'object'
				? Object.fromEntries(Object.entries(parsed).filter((entry): entry is [string, string] => typeof entry[1] === 'string'))
				: {};
		} catch {
			return {};
		}
	}
	function set(id: string, token: string) {
		try {
			adapter.session().setItem(prefix + id, token);
		} catch {}
		try {
			adapter.durable().setItem(adapter.key, JSON.stringify({ ...all(), [id]: token }));
		} catch {}
	}
	function get(id: string) {
		const token = all()[id];
		if (token) return token;
		try {
			const token = adapter.session().getItem(prefix + id);
			if (token) set(id, token);
			return token;
		} catch {
			return null;
		}
	}
	return { get, set };
}
/** Transport and ownership policy shared by builders; the codec remains an adapter. */
export function createBuilderDocumentService<Document>(adapter: {
	fetch: typeof fetch;
	endpoint: string;
	csrf: () => string | null;
	tokens: { get: (id: string) => string | null; set: (id: string, token: string) => void };
}) {
	const headers = () => ({ 'content-type': 'application/json', ...(adapter.csrf() ? { 'x-caseplay-csrf': adapter.csrf()! } : {}) });
	async function create(document: Document) {
		const response = await adapter.fetch(adapter.endpoint, { method: 'POST', headers: headers(), body: JSON.stringify({ document }) });
		const result = (await response.json()) as { id?: string; editToken?: string; message?: string };
		if (!response.ok || !result.id) throw new Error(result.message || 'Unable to save play.');
		if (result.editToken) adapter.tokens.set(result.id, result.editToken);
		return result.id;
	}
	async function save(document: Document, id: string | null, accountOwned: boolean) {
		const editToken = id && !accountOwned ? adapter.tokens.get(id) : null;
		if (id && (accountOwned || editToken)) {
			const response = await adapter.fetch(`${adapter.endpoint}/${id}`, {
				method: 'PUT',
				headers: headers(),
				body: JSON.stringify({ document, ...(editToken ? { editToken } : {}) })
			});
			if (response.ok) return { created: false, id };
			if (response.status !== 403) {
				const result = (await response.json()) as { message?: string };
				throw new Error(result.message || 'Unable to save play.');
			}
		}
		return { created: true, id: await create(document) };
	}
	return { create, save };
}
