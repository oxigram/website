// Every guide as Markdown at its path plus `.md` (/docs/handlers/ ->
// /docs/handlers.md), the same scheme starlight-pydocs uses for API pages.
import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';

export const getStaticPaths = (async () => {
	const entries = await getCollection('docs');
	return entries.map((entry) => ({ params: { slug: entry.id }, props: { entry } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ entry: CollectionEntry<'docs'> }> = ({ props: { entry } }) => {
	const { title, description } = entry.data;
	const parts = [`# ${title}`, description && `> ${description}`, entry.body?.trim()];
	return new Response(parts.filter(Boolean).join('\n\n') + '\n', {
		headers: { 'content-type': 'text/markdown; charset=utf-8' },
	});
};
