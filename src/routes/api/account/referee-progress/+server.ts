import { json, type RequestHandler } from '@sveltejs/kit';
import { isValidAccountCsrf } from '$lib/server/auth/account-session';
import { getDb } from '$lib/server/db';
import { claimRefereeExercise, mergeRefereeProgress, readRefereeProgress } from '$lib/server/db/repositories/referee-practice';
import { parseProgress } from '$lib/referee-announcement-progress';
import { consumeRateLimit, isAllowedMutationOrigin, rateLimitHeaders, rateLimitKey, readJsonRequest, RequestInputError } from '$lib/server/request-security';

const headers = { 'Cache-Control': 'private, no-store' };
export const GET: RequestHandler = async ({ locals }) => {
 if (!locals.accountUser) return json({ message: 'Sign in is required.' }, { status: 401, headers });
 return json({ seen: await readRefereeProgress(getDb(), locals.accountUser.id) }, { headers });
};
export const POST: RequestHandler = async ({ request, url, locals, cookies, getClientAddress }) => {
 if (!locals.accountUser) return json({ message: 'Sign in is required.' }, { status: 401, headers });
 if (!isAllowedMutationOrigin(request, url) || !isValidAccountCsrf(cookies.get('caseplay_account_session'), request.headers.get('x-caseplay-csrf'))) return json({ message: 'Request could not be verified.' }, { status: 403, headers });
 const limit = consumeRateLimit(rateLimitKey('referee-practice', getClientAddress(), locals.accountUser.id), 1000, 15 * 60 * 1000);
 const responseHeaders = { ...headers, ...rateLimitHeaders(limit) };
 if (!limit.allowed) return json({ message: 'Please wait before syncing more practice.' }, { status: 429, headers: responseHeaders });
 try {
  const body = await readJsonRequest<{ seen?: unknown; claim?: unknown }>(request, 90_000);
  const { seen } = parseProgress(body);
  if (seen.length > 500 || body.claim === true && seen.length !== 1) return json({ message: 'Send up to 500 situations, or claim one situation.' }, { status: 400, headers: responseHeaders });
  if (body.claim === true) {
   if (!await claimRefereeExercise(getDb(), locals.accountUser.id, seen[0])) return json({ message: 'Already practiced on another device.' }, { status: 409, headers: responseHeaders });
  } else await mergeRefereeProgress(getDb(), locals.accountUser.id, seen);
  return json({ saved: true }, { headers: responseHeaders });
 } catch (error) {
  if (error instanceof RequestInputError) return json({ message: error.message }, { status: error.status, headers: responseHeaders });
  if (error instanceof Error && /progress|history|situations|version/.test(error.message)) return json({ message: error.message }, { status: 400, headers: responseHeaders });
  throw error;
 }
};
