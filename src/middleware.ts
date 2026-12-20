// Links to a Client method or a type's bound method, in docstrings
// (`:meth:`Client.send_photo``, `:meth:`~oxigram.types.Message.reply_text``)
// and in the API reference, point at the method's anchor on a reference page;
// send them to the method's own page instead (src/pages/docs/client/ and
// src/pages/docs/bound-methods/), the decorators and handler classes to
// /docs/updates/, and Client itself
// to /docs/client/, which stands in for its reference page. Same-page
// anchors (`href="#..."`, the reference's own permalinks and table of
// contents) are left alone.
import { defineMiddleware } from 'astro:middleware';
import { boundMethodTypes } from './data/bound-methods';
import { methodCategories } from './data/client-methods';
import { updateCategories } from './data/updates';

const clientMethods = new Set(methodCategories.flatMap((category) => category.methods));
const decoratorOf = new Map(
	updateCategories.flatMap((category) => category.updates.map((u) => [u.handler, u.decorator] as const)),
);
const boundMethods = new Set(boundMethodTypes.flatMap(({ name, methods }) => methods.map((m) => `${name}.${m}`)));

const CLIENT_LINK = /href="\/docs\/api\/oxigram\/(?:client\/)?#oxigram\.(?:client\.)?Client\.(\w+)"/g;
// Client, or the oxigram.client module's page
const CLIENT_CLASS_LINK = /href="\/docs\/api\/oxigram\/(?:(?:client\/)?#oxigram\.(?:client\.)?Client|client\/)"/g;
const CLIENT_FUNCTION_LINK = /href="\/docs\/api\/oxigram\/client\/#oxigram\.client\.([a-z]\w*)"/g;
// oxigram.handlers.MessageHandler, or the class at its module's path
const HANDLER_LINK = /href="\/docs\/api\/oxigram\/handlers\/(?:\w+\/)?#oxigram\.handlers\.(?:[a-z_]\w*\.)?([A-Z]\w*)"/g;
// oxigram.types.Message.x (re-export) or oxigram.types.message.Message.x (definition)
const TYPE_LINK = /href="\/docs\/api\/oxigram\/types\/(?:\w+\/)?#oxigram\.types\.(?:[a-z_]\w*\.)?([A-Z]\w*\.\w+)"/g;

// The reference page of oxigram.client would hold Client and every method's
// docstring a second time; it sends readers to the Client pages instead, the
// anchor it was opened at (the symbol search links there) to the matching one.
const CLIENT_MODULE = /^\/docs\/api\/oxigram\/client\/?$/;
const clientRedirect = `<!doctype html>
<meta charset="utf-8">
<title>Client</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="/docs/client/">
<script>
	const name = location.hash.match(/^#oxigram\\.client\\.Client\\.(\\w+)$/)?.[1];
	const methods = ${JSON.stringify([...clientMethods])};
	location.replace(
		name === undefined ? '/docs/client/'
		: methods.includes(name) ? '/docs/client/' + name + '/'
		: name.startsWith('on_') ? '/docs/updates/#' + name
		: '/docs/client/',
	);
</script>
<meta http-equiv="refresh" content="1; url=/docs/client/">
<p>The Client is documented at <a href="/docs/client/">/docs/client/</a>.</p>
`;

// The reference's landing page, generated from oxigram's own docstring, says
// nothing of what lives elsewhere; this line points there.
const REFERENCE_ROOT = '/docs/api/oxigram/';
const REFERENCE_INTRO = `<p class="api-reference-intro">The modules, types, enums, filters and errors of the <code>oxigram</code> package. <a href="/docs/client/">Client</a> and its methods, the <a href="/docs/bound-methods/">bound methods</a> of its types, and the <a href="/docs/updates/">updates</a> it handles have pages of their own.</p>`;

export const onRequest = defineMiddleware(async (context, next) => {
	if (CLIENT_MODULE.test(context.url.pathname)) {
		return new Response(clientRedirect, { headers: { 'content-type': 'text/html; charset=utf-8' } });
	}

	const response = await next();
	if (!context.url.pathname.startsWith('/docs/')) return response;
	if (!response.headers.get('content-type')?.startsWith('text/html')) return response;

	let html = await response.text();
	if (context.url.pathname === REFERENCE_ROOT) {
		html = html.replace(/(<div class="sl-markdown-content"[^>]*>)/, `$1${REFERENCE_INTRO}`);
	}
	const rewritten = html
		.replace(CLIENT_LINK, (link, name: string) => {
			if (clientMethods.has(name)) return `href="/docs/client/${name}/"`;
			if (name.startsWith('on_')) return `href="/docs/updates/#${name}"`;
			// A method this site has no page for: the Client page lists them all.
			return 'href="/docs/client/"';
		})
		.replace(CLIENT_CLASS_LINK, 'href="/docs/client/"')
		// compose() and idle(), whose "re-exported from" links name oxigram.client:
		// the package page documents them.
		.replace(CLIENT_FUNCTION_LINK, 'href="/docs/api/oxigram/#oxigram.$1"')
		.replace(HANDLER_LINK, (link, name: string) => {
			const decorator = decoratorOf.get(name);
			return decorator === undefined ? link : `href="/docs/updates/#${decorator}"`;
		})
		.replace(TYPE_LINK, (link, slug: string) =>
			boundMethods.has(slug) ? `href="/docs/bound-methods/${slug}/"` : link,
		);
	return new Response(rewritten, response);
});
