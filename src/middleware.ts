// starlight-pydocs links docstring cross-references and annotations
// (`:meth:`Client.send_photo``, `Message | None`) to its generated module
// pages, `/docs/api/oxigram/<module>/#<dotted.path>`. This site documents
// those objects on pages of its own (Client, Types, Enums, Filters, Errors,
// Updates), so each such link is sent to the page that documents the object
// (src/lib/links.ts). Same-page anchors (`href="#..."`) are left alone.
//
// starlight-pydocs still generates its module pages under /docs/api/oxigram/,
// the model the site's pages render from. Only what has no page here (the raw
// API) is still linked there, and they are kept out of the search index, and
// out of search engines (noindex here, and out of the sitemap in
// astro.config.ts), so search finds each object on its own page.
import { defineMiddleware } from 'astro:middleware';
import { loadLinks } from './lib/links';

const REFERENCE_LINK = /href="\/docs\/api\/oxigram\/[^"#]*#([\w.]+)"/g;

export const onRequest = defineMiddleware(async (context, next) => {
	const response = await next();
	if (!context.url.pathname.startsWith('/docs/')) return response;
	if (!response.headers.get('content-type')?.startsWith('text/html')) return response;

	let html = await response.text();
	if (context.url.pathname.startsWith('/docs/api/')) {
		html = html.replace(/ data-pagefind-body(?:="")?/g, '');
		html = html.replace('</head>', '<meta name="robots" content="noindex, follow"></head>');
	}
	if (!html.includes('href="/docs/api/oxigram/')) return new Response(html, response);
	const resolve = await loadLinks();
	const rewritten = html.replace(REFERENCE_LINK, (link, path: string) => {
		const href = resolve(path);
		return href === undefined ? link : `href="${href}"`;
	});
	return new Response(rewritten, response);
});
