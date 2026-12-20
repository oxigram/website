// The kinds of update, each with its `on_*` decorator on Client and its handler
// class in oxigram.handlers, read from the API model for /docs/updates/.
// The two docstrings say the same things (what the update is, what the
// callback receives); the page takes that prose from the decorator's and the
// example from each.
import { updateCategories } from '../data/updates';
// starlight-pydocs keeps each docstring section's rendered HTML in a sidecar;
// these read it, as its own section components do. They aren't exported.
import { renderedSectionBody } from '../../node_modules/starlight-pydocs/lib/docstrings.ts';
import { loadClientApi } from './client';
import type { DocObject, RenderScope } from './api';

export interface Update {
	decorator: string;
	handler: string;
	decoratorDoc: DocObject;
	/** Missing when the handler class isn't in the API reference. */
	handlerDoc: DocObject | undefined;
	/** The decorator's prose, as HTML, without the paragraph every decorator repeats. */
	html: string;
	decoratorExample: string | undefined;
	handlerExample: string | undefined;
}

export interface UpdateGroup {
	label: string;
	description: string;
	updates: Update[];
}

export interface UpdatesApi {
	scope: RenderScope;
	categories: UpdateGroup[];
	updates: Update[];
}

let cached: Promise<UpdatesApi> | undefined;

/** Every kind of update by category, in the order src/data/updates.ts gives. */
export function loadUpdates(): Promise<UpdatesApi> {
	cached ??= build();
	return cached;
}

/** The HTML of a docstring's first section of a kind. */
function section(scope: RenderScope, doc: DocObject, test: (kind: string, value: unknown) => boolean): string | undefined {
	const index = (doc.docstring?.sections ?? []).findIndex((s) => test(s.kind, s.value));
	return index === -1 ? undefined : renderedSectionBody(scope.rendered, doc.canonicalPath, index);
}

const isExample = (kind: string, value: unknown) =>
	(kind === 'admonition' && (value as { annotation?: string }).annotation === 'example') || kind === 'examples';

// "Use it on a client (`@app.on_message(...)`) to register the handler at
// once, or on the class (...) in a plugin module": said once, atop the page.
const REPEATED = /<p>Use it on a client[\s\S]*?<\/p>\s*/;

async function build(): Promise<UpdatesApi> {
	const { scope, decorators } = await loadClientApi();
	const decoratorDocs = new Map(decorators.map(({ name, doc }) => [name, doc]));

	const make = (decorator: string, handler: string): Update[] => {
		const decoratorDoc = decoratorDocs.get(decorator);
		if (decoratorDoc === undefined) return [];
		const handlerDoc = scope.model.objectsByPath.get(`oxigram.handlers.${handler}`);
		return [
			{
				decorator,
				handler,
				decoratorDoc,
				handlerDoc,
				html: (section(scope, decoratorDoc, (kind) => kind === 'text') ?? '').replace(REPEATED, ''),
				decoratorExample: section(scope, decoratorDoc, isExample),
				handlerExample: handlerDoc && section(scope, handlerDoc, isExample),
			},
		];
	};

	const listed = new Set<string>();
	const categories: UpdateGroup[] = updateCategories.map(({ label, description, updates }) => ({
		label,
		description,
		updates: updates.flatMap(({ decorator, handler }) => {
			listed.add(decorator);
			return make(decorator, handler);
		}),
	}));
	const unlisted = [...decoratorDocs.keys()].filter((name) => !listed.has(name)).sort();
	if (unlisted.length > 0) {
		console.warn(`[updates] Not in src/data/updates.ts, shown under "Other": ${unlisted.join(', ')}`);
		categories.push({
			label: 'Other',
			description: 'Updates not sorted into a category yet.',
			updates: unlisted.flatMap((name) => {
				// on_message → MessageHandler, the usual naming.
				const handler = name.slice(3).replace(/(?:^|_)(\w)/g, (_, c: string) => c.toUpperCase()) + 'Handler';
				return make(name, handler);
			}),
		});
	}
	const missing = categories
		.flatMap((c) => c.updates)
		.filter((u) => u.handlerDoc === undefined)
		.map((u) => u.handler);
	if (missing.length > 0) console.warn(`[updates] Handler classes not in the API reference: ${missing.join(', ')}`);

	const kept = categories.filter((category) => category.updates.length > 0);
	return { scope, categories: kept, updates: kept.flatMap((category) => category.updates) };
}

/** Where a decorator, or its handler class, is documented. */
export function updateHref(decorator: string): string {
	return `/docs/updates/#${decorator}`;
}
