// /docs/enums/ as Markdown, at /docs/enums.md.
import type { APIRoute } from 'astro';
import { markdownResponse, summaryText } from '../../lib/api';
import { loadEnums } from '../../lib/enums';

export const GET: APIRoute = async () => {
	const { enums } = await loadEnums();
	const list = enums.map(({ name, doc }) => `- [\`${name}\`](/docs/enums/${name}.md): ${summaryText(doc)}`).join('\n');
	return markdownResponse(`# Enums\n\nEvery enum is importable from \`oxigram.enums\`.\n\n${list}\n`);
};
