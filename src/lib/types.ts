// oxigram's types (`Message`, `Chat`, `InlineKeyboardButton`, …) by category,
// read from the API model, for the pages under /docs/types/.
import { typeCategories } from '../data/types';
import { loadScope, type DocObject, type RenderScope } from './api';
import { loadBoundMethods, type BoundMethod } from './bound-methods';

export interface ApiType {
	name: string;
	/** The module of oxigram.types it is defined in, `message` for Message. */
	module: string;
	doc: DocObject;
	category: string;
}

export interface ApiTypeCategory {
	label: string;
	description: string;
	types: ApiType[];
}

export interface TypesApi {
	scope: RenderScope;
	categories: ApiTypeCategory[];
	types: ApiType[];
	byName: Map<string, ApiType>;
	/** Each type by its definition's dotted path (`oxigram.types.message.Message`). */
	byPath: Map<string, ApiType>;
}

// The base classes every type shares: implementation, not something a bot uses.
const INTERNAL = new Set(['Object', 'List']);

let cached: Promise<TypesApi> | undefined;

/** Every type oxigram.types exports, by category, in the order src/data/types.ts gives. */
export function loadTypes(): Promise<TypesApi> {
	cached ??= build();
	return cached;
}

interface RawModule {
	exports?: string[] | null;
	members?: Record<string, { kind: string; target_path?: string }>;
}

async function build(): Promise<TypesApi> {
	const scope = await loadScope();
	const pkg = scope.model.objectsByPath.get('oxigram.types');
	if (pkg === undefined) throw new Error('oxigram.types is not in the API reference');

	// What `from oxigram.types import X` gives: each name at its definition.
	const raw = pkg.object as RawModule;
	const exported = new Set<string>();
	for (const name of raw.exports ?? []) {
		const target = raw.members?.[name]?.target_path;
		if (target !== undefined && !INTERNAL.has(name)) exported.add(target);
	}

	// The documented modules, each one's exported classes in source order.
	const byModule = new Map<string, ApiType[]>();
	for (const module of pkg.members) {
		if (module.kind !== 'module') continue;
		const types = module.members
			.filter((member) => member.kind === 'class' && exported.has(member.path))
			.map((doc) => ({ name: doc.name, module: module.name, doc, category: '' }));
		if (types.length > 0) byModule.set(module.name, types);
	}

	const listed = new Set<string>();
	const categories: ApiTypeCategory[] = typeCategories.map(({ label, description, modules }) => ({
		label,
		description,
		types: modules.flatMap((module) => {
			listed.add(module);
			return (byModule.get(module) ?? []).map((type) => ({ ...type, category: label }));
		}),
	}));
	const unlisted = [...byModule.keys()].filter((module) => !listed.has(module)).sort();
	if (unlisted.length > 0) {
		console.warn(`[types] Modules not in src/data/types.ts, shown under "Other": ${unlisted.join(', ')}`);
		categories.push({
			label: 'Other',
			description: 'Types not sorted into a category yet.',
			types: unlisted.flatMap((module) => byModule.get(module)!.map((type) => ({ ...type, category: 'Other' }))),
		});
	}

	const types = categories.flatMap((category) => category.types);
	return {
		scope,
		categories: categories.filter((category) => category.types.length > 0),
		types,
		byName: new Map(types.map((type) => [type.name, type])),
		byPath: new Map(types.map((type) => [type.doc.path, type])),
	};
}

/** The page of a type. */
export function typeHref(name: string): string {
	return `/docs/types/${name}/`;
}

export interface TypeMembers {
	/** Methods that call the client, each with a page under /docs/bound-methods/. */
	bound: BoundMethod[];
	/** Its own other public methods, properties and documented attributes. */
	own: DocObject[];
	/** The same, inherited from a base other than the ones every type shares. */
	inherited: DocObject[];
}

// Members from the bases every type shares (Object, FromDict) are plumbing.
const INTERNAL_BASES = /^oxigram\.types\.(?:object|_from_dict)\./;

/** A type's members as its page shows them. */
export async function typeMembers(doc: DocObject): Promise<TypeMembers> {
	const { byPath } = await loadBoundMethods();
	const members = doc.members.filter(
		(m) => !m.name.startsWith('_') && !INTERNAL_BASES.test(m.inheritedFrom ?? m.canonicalPath),
	);
	// Plain attributes are listed in the docstring's Attributes section already.
	const shown = (m: DocObject) =>
		!byPath.has(m.canonicalPath) && (m.kind !== 'attribute' || m.labels.includes('property') || Boolean(m.docstring?.value));
	return {
		bound: members.flatMap((m) => byPath.get(m.canonicalPath) ?? []),
		own: members.filter((m) => shown(m) && m.inheritedFrom === undefined),
		inherited: members.filter((m) => shown(m) && m.inheritedFrom !== undefined),
	};
}
