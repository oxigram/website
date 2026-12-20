// Every enum page as Markdown at its path plus `.md`
// (/docs/enums/ChatType/ -> /docs/enums/ChatType.md).
import type { APIRoute, GetStaticPaths } from 'astro';
import { markdownResponse, objectMarkdown } from '../../../lib/api';
import { loadEnums, type ApiEnum } from '../../../lib/enums';

export const getStaticPaths = (async () => {
	const { enums } = await loadEnums();
	return enums.map((e) => ({ params: { enum: e.name }, props: { e } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ e: ApiEnum }> = ({ props: { e } }) =>
	markdownResponse(objectMarkdown(e.doc, e.name, { members: e.members }));
