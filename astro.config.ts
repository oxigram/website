import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import starlight from '@astrojs/starlight';
import starlightPydocs, { pydocsSidebarGroup } from 'starlight-pydocs';
import lucode from 'lucode-starlight';
import starlightLlmsTxt from 'starlight-llms-txt';
import { boundMethodTypes } from './src/data/bound-methods';
import { methodCategories } from './src/data/client-methods';

// The API reference is read from the Griffe dump that oxigram's release
// workflow attaches to each GitHub release, so it matches what's on PyPI.
// The latest release is used unless OXIGRAM_RELEASE names a tag.
// Set OXIGRAM_SRC to a checkout's `python/` directory to document unreleased
// code instead, e.g. OXIGRAM_SRC=../oxigram/python bunx cf dev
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

async function apiSource() {
	const src = process.env.OXIGRAM_SRC;
	if (src) {
		return {
			search: [src],
			// The same extension the release workflow passes to `griffe dump`.
			extensions: [`${src}/../scripts/griffe_client_methods.py`],
			sourceLink: { host: 'github', repo, ref: 'master', root: `${src}/..` },
		} as const;
	}
	const tag = process.env.OXIGRAM_RELEASE || (await latestRelease());
	return {
		source: { url: `https://github.com/${repo}/releases/download/${tag}/oxigram-api.json` },
		// The dump's relative file paths start at the repository root, where
		// the release workflow runs griffe.
		sourceLink: { host: 'github', repo, ref: tag },
	} as const;
}

// https://astro.build/config
export default defineConfig({
	site: 'https://oxigram.dev',
	redirects: {
		// The decorators are documented with their handler classes now.
		'/docs/client/decorators': '/docs/updates/',
	},
	// The site is fully prerendered: no sessions, so the adapter skips its SESSION KV binding.
	session: false,
	adapter: cloudflare({
		// No runtime image transforms, so the adapter skips its IMAGES binding.
		imageService: 'passthrough',
		// Every page is static. starlight-pydocs reads its dump from disk while
		// prerendering, which needs Node rather than workerd.
		prerenderEnvironment: 'node',
	}),
	integrations: [
		starlight({
			title: 'oxigram',
			description: 'Documentation for oxigram, a Pyrogram-compatible Telegram client library with a native Rust core.',
			logo: { src: './src/assets/mark.svg', alt: '' },
			favicon: '/favicon.svg',
			social: [
				{ icon: 'github', label: 'GitHub', href: 'https://github.com/oxigram/oxigram' },
			],
			editLink: { baseUrl: 'https://github.com/oxigram/website/edit/master/' },
			customCss: ['./src/styles/docs.css'],
			components: {
				// Lucode's title with a page menu: copy/view as Markdown, open in AI chats
				PageTitle: './src/components/PageTitle.astro',
			},
			plugins: [
				lucode({
					// PageTitle is overridden on purpose (src/components/PageTitle.astro)
					warnOverrides: false,
					navLinks: [
						{ label: 'Docs', link: '/docs/' },
						{ label: 'Client', link: '/docs/client/' },
						{ label: 'API reference', link: '/docs/api/oxigram/' },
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
							label: 'Bound methods',
							url: 'https://oxigram.dev/docs/bound-methods.md',
							description: 'The methods of Message, Chat, User and other types that call the client',
						},
						{
							label: 'API reference (llms.txt)',
							url: 'https://oxigram.dev/docs/api/oxigram/llms.txt',
							description: 'Every module, class and function of the oxigram package',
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
							...(await apiSource()),
							members: {
								exclude: [
									// Documented once, at the path it is defined at: Client on
									// /docs/client/, each type on its module's page. Without these
									// the package and oxigram.types pages repeat every one in full.
									'oxigram.Client',
									...[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((letter) => `oxigram.types.${letter}*`),
									// Handler classes: oxigram.handlers lists them, each with its
									// summary and a link to /docs/updates/, which documents it
									// with its decorator. Their modules and inherited members would
									// only repeat that.
									'oxigram.handlers.*_handler',
									'oxigram.handlers.handler',
									'oxigram.handlers.?*Handler.*',
									// Implementation modules that aren't part of the public API.
									'oxigram.bridge',
									'oxigram.dispatcher',
									'oxigram.srp',
									'oxigram.rpc_error',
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
			// Drops oxigram.client from the API reference's sidebar group: Client has its own.
			routeMiddleware: './src/route-middleware.ts',
			sidebar: [
				{
					label: 'Guides',
					items: [
						{ label: 'Getting started', slug: 'docs' },
						{ label: 'Coming from Pyrogram', slug: 'docs/coming-from-pyrogram' },
						{ label: 'Handlers and filters', slug: 'docs/handlers' },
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
				pydocsSidebarGroup,
			],
		}),
	],
});
