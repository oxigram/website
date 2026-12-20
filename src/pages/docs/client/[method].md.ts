// Every client method page as Markdown at its path plus `.md`
// (/docs/client/send_message/ -> /docs/client/send_message.md), the scheme the
// guides and the generated API pages use.
import type { APIRoute, GetStaticPaths } from 'astro';
import { loadClientApi, markdownResponse, objectMarkdown, type ClientMethod } from '../../../lib/client';

export const getStaticPaths = (async () => {
	const { methods } = await loadClientApi();
	return methods.map((method) => ({ params: { method: method.name }, props: { method } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ method: ClientMethod }> = ({ props: { method } }) =>
	markdownResponse(objectMarkdown(method.doc, `Client.${method.name}()`));
