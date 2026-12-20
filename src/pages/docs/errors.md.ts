// /docs/errors/ as Markdown, at /docs/errors.md.
import type { APIRoute } from 'astro';
import { markdownResponse, summaryText } from '../../lib/api';
import { loadErrors } from '../../lib/errors';

export const GET: APIRoute = async () => {
	const { exceptions, families } = await loadErrors();
	const parts = [
		'# Errors',
		'Everything here is importable from `oxigram.errors`.',
		'## Exceptions',
		exceptions.map((doc) => `- \`${doc.name}\`: ${summaryText(doc)}`).join('\n'),
		'## RPC errors',
		"Each is a subclass of its code's family, itself a subclass of `RPCError`.",
	];
	for (const { code, name, title, errors } of families) {
		parts.push(`### ${code} ${name}`, `${title}.`);
		if (errors.length > 0) {
			parts.push(['| Error | ID | Message |', '| --- | --- | --- |', ...errors.map((e) => `| \`${e.name}\` | \`${e.id}\` | ${e.message.replace(/\|/g, '\\|')} |`)].join('\n'));
		}
	}
	return markdownResponse(parts.join('\n\n') + '\n');
};
