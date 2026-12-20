// /docs/client/ as Markdown, at /docs/client.md: the constructor, then every
// method by category, linking to each method's own `.md` page.
import type { APIRoute } from 'astro';
import { loadClientApi, markdownResponse, objectMarkdown, summaryText } from '../../lib/client';

export const GET: APIRoute = async () => {
	const { client, categories, decorators } = await loadClientApi();
	const parts = [objectMarkdown(client, 'Client', { members: false }).trim(), '## Methods'];
	for (const { label, description, methods } of categories) {
		parts.push(`### ${label}`, description);
		parts.push(methods.map(({ name, doc }) => `- [\`${name}()\`](/docs/client/${name}.md): ${summaryText(doc)}`).join('\n'));
	}
	parts.push(
		'## Decorators',
		decorators.map(({ name, doc }) => `- \`@${name}()\`: ${summaryText(doc)}`).join('\n'),
		'Each is documented with its handler class in [Updates](/docs/updates.md).',
	);
	return markdownResponse(parts.join('\n\n') + '\n');
};
