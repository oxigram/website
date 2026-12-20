// /docs/filters/ as Markdown, at /docs/filters.md.
import type { APIRoute } from 'astro';
import { markdownResponse, objectMarkdown, summaryText } from '../../lib/api';
import { loadFilters } from '../../lib/filters';

export const GET: APIRoute = async () => {
	const { simple, parametrized, custom } = await loadFilters();
	const parts = [
		'# Filters',
		'Combine filters with `&`, `|` and `~`: `filters.text & ~filters.bot`.',
		'## Ready-made filters',
		simple.map((doc) => `- \`${doc.name}\`: ${summaryText(doc)}`).join('\n'),
		'## Filters with arguments',
		...parametrized.map((doc) => objectMarkdown(doc, doc.name).replace(/^# /, '### ').trim()),
		'## Custom filters',
		...custom.map((doc) => objectMarkdown(doc, doc.name).replace(/^# /, '### ').trim()),
	];
	return markdownResponse(parts.join('\n\n') + '\n');
};
