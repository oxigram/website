// Links to a Client method in docstrings (`:meth:`Client.send_photo``) and in
// the API reference point at the method's anchor on a reference page; send
// them to the method's own page instead (src/pages/docs/client/), and the
// decorators to theirs. Same-page anchors (`href="#..."`, the reference's own
// permalinks and table of contents) are left alone.
import { defineMiddleware } from 'astro:middleware';
import { methodCategories } from './data/client-methods';

const clientMethods = new Set(methodCategories.flatMap((category) => category.methods));

const CLIENT_LINK = /href="\/docs\/api\/oxigram\/(?:client\/)?#oxigram\.(?:client\.)?Client\.(\w+)"/g;

export const onRequest = defineMiddleware(async (context, next) => {
	const response = await next();
	if (!context.url.pathname.startsWith('/docs/')) return response;
	if (!response.headers.get('content-type')?.startsWith('text/html')) return response;

	const html = await response.text();
	const rewritten = html.replace(CLIENT_LINK, (link, name: string) => {
		if (clientMethods.has(name)) return `href="/docs/client/${name}/"`;
		if (name.startsWith('on_')) return `href="/docs/client/decorators/#${name}"`;
		return link;
	});
	return new Response(rewritten, response);
});
