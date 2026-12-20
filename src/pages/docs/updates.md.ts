// /docs/updates/ as Markdown, at /docs/updates.md: each kind of update's
// decorator, with its handler class named.
import type { APIRoute } from 'astro';
import { markdownResponse, objectMarkdown } from '../../lib/api';
import { loadUpdates } from '../../lib/updates';

export const GET: APIRoute = async () => {
	const { categories } = await loadUpdates();
	const parts = [
		'# Updates',
		'Each kind of update has a decorator on Client and a handler class in `oxigram.handlers` for `add_handler`; both take `filters`, and the decorator also takes `group`.',
	];
	for (const { label, description, updates } of categories) {
		parts.push(`## ${label}`, description);
		for (const { decorator, handler, decoratorDoc } of updates) {
			parts.push(
				objectMarkdown(decoratorDoc, `@${decorator}()`).replace(/^# /, '### ').trim(),
				`Handler class: \`oxigram.handlers.${handler}\`.`,
			);
		}
	}
	return markdownResponse(parts.join('\n\n') + '\n');
};
