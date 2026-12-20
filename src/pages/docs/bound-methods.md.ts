// /docs/bound-methods/ as Markdown, at /docs/bound-methods.md, linking to
// each method's own `.md` page.
import type { APIRoute } from 'astro';
import { markdownResponse, summaryText } from '../../lib/api';
import { loadBoundMethods } from '../../lib/bound-methods';

export const GET: APIRoute = async () => {
	const { types } = await loadBoundMethods();
	const parts = ['# Bound methods'];
	for (const { type, doc, methods } of types) {
		parts.push(`## ${type}`, summaryText(doc));
		parts.push(
			methods
				.map((m) => `- [\`${m.name}()\`](/docs/bound-methods/${m.slug}.md): ${summaryText(m.doc)}`)
				.join('\n'),
		);
	}
	return markdownResponse(parts.join('\n\n') + '\n');
};
