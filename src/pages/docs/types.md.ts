// /docs/types/ as Markdown, at /docs/types.md, linking to each type's own `.md` page.
import type { APIRoute } from 'astro';
import { markdownResponse, summaryText } from '../../lib/api';
import { loadTypes } from '../../lib/types';

export const GET: APIRoute = async () => {
	const { categories } = await loadTypes();
	const parts = ['# Types', 'Every type is importable from `oxigram.types`.'];
	for (const { label, description, types } of categories) {
		parts.push(`## ${label}`, description);
		parts.push(types.map(({ name, doc }) => `- [\`${name}\`](/docs/types/${name}.md): ${summaryText(doc)}`).join('\n'));
	}
	return markdownResponse(parts.join('\n\n') + '\n');
};
