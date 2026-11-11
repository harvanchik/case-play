import type { PageServerLoad } from './$types';
export const load: PageServerLoad = ({ locals, setHeaders }) => {
 setHeaders({ 'Cache-Control': 'private, no-store' });
 return { practiceOwner: locals.accountUser?.id ?? 'guest' };
};
