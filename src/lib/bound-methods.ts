// The bound methods of oxigram's types (`Message.reply_text`,
// `CallbackQuery.answer`, …), read from the API model, for the pages under
// /docs/bound-methods/.
import { boundMethodTypes } from '../data/bound-methods';
import { loadScope, type DocObject, type RenderScope } from './api';

export interface BoundMethod {
	/** `Message.reply_text`: the page's slug and title. */
	slug: string;
	type: string;
	name: string;
	doc: DocObject;
}

export interface BoundMethodGroup {
	type: string;
	/** The type itself, for its summary and a link to its reference. */
	doc: DocObject;
	methods: BoundMethod[];
}

export interface BoundMethodsApi {
	scope: RenderScope;
	types: BoundMethodGroup[];
	methods: BoundMethod[];
	/** Each method by its definition's dotted path (`oxigram.types.message.Message.reply_text`). */
	byPath: Map<string, BoundMethod>;
}

let cached: Promise<BoundMethodsApi> | undefined;

/** Every type's bound methods, in the order src/data/bound-methods.ts gives. */
export function loadBoundMethods(): Promise<BoundMethodsApi> {
	cached ??= build();
	return cached;
}

/** Async, or returning an async iterator: a method that calls the client. */
function isBound(member: DocObject): boolean {
	if (member.kind !== 'function' || member.name.startsWith('_')) return false;
	if (member.labels.includes('async')) return true;
	const returns = (member.object as { returns?: unknown }).returns;
	return JSON.stringify(returns ?? null).includes('"AsyncIterator"');
}

async function build(): Promise<BoundMethodsApi> {
	const scope = await loadScope();

	// Each public type of oxigram.types, at the path it is defined at (its
	// module's page), once.
	const classes = new Map<string, DocObject>();
	for (const doc of scope.model.objectsByPath.values()) {
		if (doc.kind !== 'class' || doc.path !== doc.canonicalPath) continue;
		if (!doc.path.startsWith('oxigram.types.') || doc.name.startsWith('_')) continue;
		if (doc.members.some(isBound)) classes.set(doc.name, doc);
	}

	const groups: BoundMethodGroup[] = [];
	const unlisted: string[] = [];
	const listedTypes = new Set(boundMethodTypes.map(({ name }) => name));
	const order = [
		...boundMethodTypes,
		...[...classes.keys()]
			.filter((name) => !listedTypes.has(name))
			.sort()
			.map((name) => ({ name, methods: [] as string[] })),
	];
	for (const { name: type, methods: listed } of order) {
		const doc = classes.get(type);
		if (doc === undefined) continue;
		const bound = new Map(doc.members.filter(isBound).map((member) => [member.name, member]));
		const names = [...listed.filter((name) => bound.has(name))];
		for (const name of bound.keys()) {
			if (!listed.includes(name)) {
				names.push(name);
				unlisted.push(`${type}.${name}`);
			}
		}
		groups.push({
			type,
			doc,
			methods: names.map((name) => ({ slug: `${type}.${name}`, type, name, doc: bound.get(name)! })),
		});
	}
	if (unlisted.length > 0) {
		console.warn(
			`[bound methods] Not in src/data/bound-methods.ts, so not in the sidebar: ${unlisted.join(', ')}`,
		);
	}

	const methods = groups.flatMap((group) => group.methods);
	return { scope, types: groups, methods, byPath: new Map(methods.map((m) => [m.doc.canonicalPath, m])) };
}

/** The page of a bound method, by its `Type.method` slug. */
export function boundMethodHref(slug: string): string {
	return `/docs/bound-methods/${slug}/`;
}
