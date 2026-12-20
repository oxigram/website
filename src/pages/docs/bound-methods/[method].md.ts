// Every bound method page as Markdown at its path plus `.md`
// (/docs/bound-methods/Message.reply_text/ -> /docs/bound-methods/Message.reply_text.md).
import type { APIRoute, GetStaticPaths } from 'astro';
import { markdownResponse, objectMarkdown } from '../../../lib/api';
import { loadBoundMethods, type BoundMethod } from '../../../lib/bound-methods';

export const getStaticPaths = (async () => {
	const { methods } = await loadBoundMethods();
	return methods.map((method) => ({ params: { method: method.slug }, props: { method } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ method: BoundMethod }> = ({ props: { method } }) =>
	markdownResponse(objectMarkdown(method.doc, `${method.type}.${method.name}()`));
