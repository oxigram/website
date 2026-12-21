// Every raw API page as Markdown at its path plus `.md`
// (/docs/raw/functions/messages/SendMessage/ -> /docs/raw/functions/messages/SendMessage.md).
import type { APIRoute, GetStaticPaths } from 'astro';
import { markdownResponse } from '../../../lib/api';
import { loadRaw, rawPageMarkdown, type RawPage } from '../../../lib/raw';

export const getStaticPaths = (async () => {
	const { pages } = await loadRaw();
	return [...pages].map(([path, page]) => ({ params: { path }, props: { page } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ page: RawPage }> = async ({ props: { page } }) =>
	markdownResponse(rawPageMarkdown(await loadRaw(), page));
