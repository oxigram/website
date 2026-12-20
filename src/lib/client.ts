// Client's methods and decorators, read from the same API model the reference
// pages render (starlight-pydocs), for the pages under /docs/client/.
import { methodCategories } from '../data/client-methods';
import { updateCategories } from '../data/updates';
import { loadScope, type DocObject, type RenderScope } from './api';

export { markdownResponse, objectMarkdown, summaryHtml, summaryText } from './api';

const CLIENT_PATH = 'oxigram.client.Client';

export interface ClientMethod {
	name: string;
	doc: DocObject;
}

export interface ClientCategory {
	label: string;
	description: string;
	methods: ClientMethod[];
}

export interface ClientApi {
	scope: RenderScope;
	client: DocObject;
	categories: ClientCategory[];
	methods: ClientMethod[];
	decorators: ClientMethod[];
}

let cached: Promise<ClientApi> | undefined;

/** Client's documented methods by category, and its `on_*` decorators (documented on /docs/updates/). */
export function loadClientApi(): Promise<ClientApi> {
	cached ??= build();
	return cached;
}

async function build(): Promise<ClientApi> {
	const scope = await loadScope();
	const client = scope.model.objectsByPath.get(CLIENT_PATH);
	if (client === undefined) throw new Error(`${CLIENT_PATH} is not in the API reference`);

	const byName = new Map<string, DocObject>();
	const decorators: ClientMethod[] = [];
	for (const member of client.members) {
		if (member.kind === 'function') byName.set(member.name, member);
		else if (member.name.startsWith('on_')) decorators.push({ name: member.name, doc: member });
	}

	const listed = new Set<string>();
	const categories: ClientCategory[] = methodCategories.map(({ label, description, methods }) => ({
		label,
		description,
		methods: methods.flatMap((name) => {
			listed.add(name);
			const doc = byName.get(name);
			return doc === undefined ? [] : [{ name, doc }];
		}),
	}));
	const unlisted = [...byName.keys()].filter((name) => !listed.has(name)).sort();
	if (unlisted.length > 0) {
		console.warn(
			`[client methods] Not in src/data/client-methods.ts, shown under "Other": ${unlisted.join(', ')}`,
		);
		categories.push({
			label: 'Other',
			description: 'Methods not sorted into a category yet.',
			methods: unlisted.map((name) => ({ name, doc: byName.get(name)! })),
		});
	}

	return {
		scope,
		client,
		categories: categories.filter((category) => category.methods.length > 0),
		methods: categories.flatMap((category) => category.methods),
		decorators: decorators.sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name)),
	};
}

const decoratorOrder = updateCategories.flatMap((category) => category.updates.map((u) => u.decorator));

function rank(name: string): number {
	const index = decoratorOrder.indexOf(name);
	return index === -1 ? decoratorOrder.length : index;
}

/** The page of a client method. */
export function methodHref(name: string): string {
	return `/docs/client/${name}/`;
}
