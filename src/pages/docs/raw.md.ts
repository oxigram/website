// /docs/raw/ as Markdown, at /docs/raw.md, linking to each namespace's `.md` page.
import type { APIRoute } from 'astro';
import { markdownResponse } from '../../lib/api';
import { loadRaw } from '../../lib/raw';

export const GET: APIRoute = async () => {
	const { layer, docsLayer, indexes } = await loadRaw();
	const list = (category: 'functions' | 'types') =>
		indexes
			.filter((page) => page.category === category)
			.map((page) => `- [${page.title}](/docs/raw/${page.path}.md)`)
			.join('\n');
	return markdownResponse(
		[
			'# Raw API',
			`Every function and type of Telegram's API (schema layer ${layer}), under \`oxigram.raw\`. Build a function from \`oxigram.raw.functions\` and run it with \`await app.invoke(...)\`; parameters are keyword arguments, and optional ones can be left out (\`self\` is \`is_self\`). Descriptions are Telegram's, from its docs for layer ${docsLayer}; what's newer has none.`,
			'## Functions',
			list('functions'),
			'## Types',
			'Constructors listed under the type they build.',
			list('types'),
		].join('\n\n') + '\n',
	);
};
