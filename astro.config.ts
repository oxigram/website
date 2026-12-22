import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import sitemap from '@astrojs/sitemap';
import starlightPydocs from 'starlight-pydocs';
import lucode from 'lucode-starlight';
import starlightLlmsTxt from 'starlight-llms-txt';
import { boundMethodTypes } from './src/data/bound-methods';
import { methodCategories } from './src/data/client-methods';

// The API reference is read from the Griffe dump that oxigram's release
// workflow attaches to each GitHub release, so it matches what's on PyPI.
// The latest release is used unless OXIGRAM_RELEASE names a tag.
// Set OXIGRAM_SRC to a checkout's `python/` directory to document unreleased
// code instead, e.g. OXIGRAM_SRC=../oxigram/python bun run dev
const repo = 'oxigram/oxigram';

// Read from the redirect of /releases/latest rather than the GitHub API,
// which rate-limits unauthenticated builds on shared machines.
async function latestRelease(): Promise<string> {
	const res = await fetch(`https://github.com/${repo}/releases/latest`, {
		method: 'HEAD',
		redirect: 'manual',
	});
	const tag = res.headers.get('location')?.match(/\/releases\/tag\/([^/?#]+)$/)?.[1];
	if (!tag) throw new Error(`Can't find oxigram's latest release (GitHub answered ${res.status})`);
	return decodeURIComponent(tag);
}

const src = process.env.OXIGRAM_SRC;
const tag = src ? undefined : process.env.OXIGRAM_RELEASE || (await latestRelease());

// The version the homepage shows: the release documented, or the checkout's
// Cargo.toml version (where oxigram keeps it) when documenting OXIGRAM_SRC.
const version =
	tag ?? `v${readFileSync(`${src}/../Cargo.toml`, 'utf8').match(/^version\s*=\s*"([^"]+)"/m)?.[1]}`;

function apiSource() {
	if (src) {
		return {
			search: [src],
			// The same extension the release workflow passes to `griffe dump`.
			extensions: [`${src}/../scripts/griffe_client_methods.py`],
			sourceLink: { host: 'github', repo, ref: 'master', root: `${src}/..` },
		} as const;
	}
	return {
		source: { url: `https://github.com/${repo}/releases/download/${tag}/oxigram-api.json` },
		// The dump's relative file paths start at the repository root, where
		// the release workflow runs griffe.
		sourceLink: { host: 'github', repo, ref: tag },
	} as const;
}

// oxigram.raw's classes are built at runtime from the TL schema the native
// core bundles, so they aren't in the dump: /docs/raw/ reads the schema files
// themselves (src/lib/raw.ts), from the checkout or the release's tag.
const tlSource = src
	? { dir: `${src}/../src/tl` }
	: { url: `https://raw.githubusercontent.com/${repo}/${encodeURIComponent(tag!)}/src/tl` };

// https://astro.build/config
export default defineConfig({
	site: 'https://oxigram.dev',
	// A raw type's page is /docs/raw/base/<name>/; the types are listed by
	// namespace under /docs/raw/types/.
	redirects: { '/docs/raw/base': '/docs/raw/#types' },
	vite: {
		define: {
			'import.meta.env.OXIGRAM_VERSION': JSON.stringify(version),
			'import.meta.env.OXIGRAM_TL': JSON.stringify(tlSource),
		},
	},
	integrations: [
		// Starlight adds this itself when it's missing; it's here to leave out
		// the generated module pages under /docs/api/, which src/middleware.ts
		// marks noindex: each object they hold has a page of its own.
		sitemap({ filter: (page) => !new URL(page).pathname.startsWith('/docs/api/') }),
		starlight({
			title: 'oxigram',
			description: 'Documentation for oxigram, a Pyrogram-compatible Telegram client library with a native Rust core.',
			favicon: '/favicon.svg',
			// The link preview for every docs page (public/og.png, 1200×630).
			head: [
				{ tag: 'meta', attrs: { property: 'og:image', content: 'https://oxigram.dev/og.png' } },
				{ tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
				{ tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
				{ tag: 'meta', attrs: { property: 'og:image:alt', content: 'oxigram: the Pyrogram API, rebuilt in Rust' } },
			],
			social: [
				{ icon: 'github', label: 'GitHub', href: 'https://github.com/oxigram/oxigram' },
			],
			editLink: { baseUrl: 'https://github.com/oxigram/website/edit/master/' },
			customCss: ['./src/styles/docs.css'],
			components: {
				// Lucode's title with a page menu: copy/view as Markdown, open in AI chats
				PageTitle: './src/components/PageTitle.astro',
				// The landing page's mark and wordmark (src/components/SiteTitle.astro)
				Header: './src/components/Header.astro',
			},
			plugins: [
				lucode({
					// PageTitle and Header are overridden on purpose (src/components/)
					warnOverrides: false,
					navLinks: [
						{ label: 'Docs', link: '/docs/' },
						{ label: 'Client', link: '/docs/client/' },
						{ label: 'Types', link: '/docs/types/' },
					],
				}),
				starlightLlmsTxt({
					projectName: 'oxigram',
					description:
						'oxigram is a Pyrogram-compatible Telegram client library for Python with a native Rust core (grammers). Bots written for Pyrogram 2.0.106 or Hydrogram run unchanged.',
					optionalLinks: [
						{
							label: 'Client',
							url: 'https://oxigram.dev/docs/client.md',
							description: "Client's constructor and every method by category, each linking to its own page",
						},
						{
							label: 'Updates',
							url: 'https://oxigram.dev/docs/updates.md',
							description: 'Every kind of update, with its decorator and handler class',
						},
						{
							label: 'Types',
							url: 'https://oxigram.dev/docs/types.md',
							description: 'Every type by category, each linking to its own page',
						},
						{
							label: 'Bound methods',
							url: 'https://oxigram.dev/docs/bound-methods.md',
							description: 'The methods of Message, Chat, User and other types that call the client',
						},
						{
							label: 'Enums',
							url: 'https://oxigram.dev/docs/enums.md',
							description: 'Every enumeration, each linking to its own page',
						},
						{
							label: 'Filters',
							url: 'https://oxigram.dev/docs/filters.md',
							description: 'The built-in filters and how to write a custom one',
						},
						{
							label: 'Errors',
							url: 'https://oxigram.dev/docs/errors.md',
							description: 'The exceptions oxigram raises, and every RPC error by code',
						},
						{
							label: 'Raw API',
							url: 'https://oxigram.dev/docs/raw.md',
							description: "Every function and type of Telegram's TL schema under oxigram.raw, by namespace",
						},
					],
				}),
				starlightPydocs({
					packages: [
						{
							name: 'oxigram',
							label: 'API reference',
							base: 'docs/api/oxigram',
							docstringStyle: 'google',
							...apiSource(),
							members: {
								exclude: [
									// The site's own pages (src/pages/docs/) render from this model:
									// Client, types, enums, filters, errors and updates each have
									// pages of their own. The generated module pages aren't linked;
									// these keep the model to what those pages need.
									//
									// Documented once, at the path it is defined at.
									'oxigram.Client',
									...[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((letter) => `oxigram.types.${letter}*`),
									// Handler classes: oxigram.handlers lists them, each with its
									// summary and a link to /docs/updates/, which documents it
									// with its decorator. Their modules and inherited members would
									// only repeat that.
									'oxigram.handlers.*_handler',
									'oxigram.handlers.handler',
									'oxigram.handlers.?*Handler.*',
									// RPC errors: /docs/errors/ lists them in a table, from their
									// ID and MESSAGE. Their members would repeat RPCError's 550 times.
									'oxigram.errors.?*.*',
									// Implementation modules that aren't part of the public API.
									'oxigram.emoji',
									'oxigram.parser',
									'oxigram.sync',
									'oxigram.utils',
									'oxigram.types.object',
									'oxigram.types.formatted',
									'oxigram.bridge',
									'oxigram.dispatcher',
									'oxigram.srp',
									'oxigram.session_string',
									'oxigram.client.legacy',
									'oxigram.client.base',
									'oxigram.client.decorators',
									'oxigram.client.methods',
									'oxigram.client.methods.**',
									'oxigram.raw.core',
									'oxigram.raw.lazy',
								],
							},
						},
					],
					components: {
						// A bound method's docstring is on its own page, and a handler class's
						// on /docs/updates/; the reference links there.
						FunctionDoc: './src/components/pydocs/FunctionDoc.astro',
						ClassDoc: './src/components/pydocs/ClassDoc.astro',
					},
				}),
			],
			// Fills in the Types and Enums groups below from the API dump.
			routeMiddleware: './src/route-middleware.ts',
			sidebar: [
				{
					label: 'Guides',
					items: [
						{ label: 'Getting started', slug: 'docs' },
						{ label: 'Coming from Pyrogram', slug: 'docs/coming-from-pyrogram' },
						{ label: 'Signing in and running', slug: 'docs/running' },
						{ label: 'Handlers and filters', slug: 'docs/handlers' },
						{ label: 'Text formatting', slug: 'docs/formatting' },
						{ label: 'Keyboards and buttons', slug: 'docs/keyboards' },
						{ label: 'Files and media', slug: 'docs/media' },
						{ label: 'Errors and flood waits', slug: 'docs/handling-errors' },
						{ label: 'New in oxigram', slug: 'docs/new-in-oxigram' },
						{ label: 'Known divergences', slug: 'docs/divergences' },
					],
				},
				{
					// One page per method (src/pages/docs/client/), by category.
					label: 'Client',
					items: [
						{ label: 'Overview', link: '/docs/client/' },
						{ label: 'Updates', link: '/docs/updates/' },
						...methodCategories.map(({ label, methods }) => ({
							label,
							collapsed: true,
							items: methods.map((name) => ({ label: name, link: `/docs/client/${name}/` })),
						})),
					],
				},
				{
					// One page per type (src/pages/docs/types/), by category: the
					// route middleware puts them in.
					label: 'Types',
					items: [{ label: 'Overview', link: '/docs/types/' }],
				},
				{
					// One page per bound method (src/pages/docs/bound-methods/), by type.
					label: 'Bound methods',
					items: [
						{ label: 'Overview', link: '/docs/bound-methods/' },
						...boundMethodTypes.map(({ name: type, methods }) => ({
							label: type,
							collapsed: true,
							items: methods.map((name) => ({ label: name, link: `/docs/bound-methods/${type}.${name}/` })),
						})),
					],
				},
				{
					// One page per enum (src/pages/docs/enums/): the route middleware puts them in.
					label: 'Enums',
					collapsed: true,
					items: [{ label: 'Overview', link: '/docs/enums/' }],
				},
				{
					label: 'Reference',
					items: [
						{ label: 'Filters', link: '/docs/filters/' },
						{ label: 'Errors', link: '/docs/errors/' },
					],
				},
				{
					// One index per namespace of the TL schema (src/pages/docs/raw/),
					// listing each object's page: the route middleware puts them in.
					label: 'Raw API',
					collapsed: true,
					items: [{ label: 'Overview', link: '/docs/raw/' }],
				},
			],
		}),
	],
});
