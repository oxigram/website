// /docs/client/decorators/ as Markdown, at /docs/client/decorators.md.
import type { APIRoute } from 'astro';
import { loadClientApi, markdownResponse, objectMarkdown } from '../../../lib/client';

export const GET: APIRoute = async () => {
	const { decorators } = await loadClientApi();
	const sections = decorators.map(({ name, doc }) =>
		objectMarkdown(doc, `@${name}()`).replace(/^# /, '## ').trim(),
	);
	return markdownResponse(['# Decorators', ...sections].join('\n\n') + '\n');
};
