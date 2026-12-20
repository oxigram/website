// Every type page as Markdown at its path plus `.md`
// (/docs/types/Message/ -> /docs/types/Message.md).
import type { APIRoute, GetStaticPaths } from 'astro';
import { markdownResponse, objectMarkdown, summaryText } from '../../../lib/api';
import { loadTypes, typeMembers, type ApiType } from '../../../lib/types';

export const getStaticPaths = (async () => {
	const { types } = await loadTypes();
	return types.map((type) => ({ params: { type: type.name }, props: { type } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ type: ApiType }> = async ({ props: { type } }) => {
	const { bound, own } = await typeMembers(type.doc);
	let body = objectMarkdown(type.doc, type.name, { members: own });
	if (bound.length > 0) {
		const list = bound.map((m) => `- [\`${m.name}()\`](/docs/bound-methods/${m.slug}.md): ${summaryText(m.doc)}`);
		body = body.trimEnd() + `\n\n## Bound methods\n\n${list.join('\n')}\n`;
	}
	return markdownResponse(body);
};
