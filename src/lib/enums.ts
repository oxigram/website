// oxigram's enumerations (`ChatType`, `ParseMode`, …), read from the API
// model, for the pages under /docs/enums/.
import { loadScope, type DocObject, type RenderScope } from './api';

export interface ApiEnum {
	name: string;
	doc: DocObject;
	/** The enum's members, in definition order. */
	members: DocObject[];
}

export interface EnumsApi {
	scope: RenderScope;
	enums: ApiEnum[];
	byName: Map<string, ApiEnum>;
}

// The base the string enums share: implementation, not something a bot uses.
const INTERNAL = new Set(['AutoName']);

let cached: Promise<EnumsApi> | undefined;

/** Every enum oxigram.enums exports, alphabetically. */
export function loadEnums(): Promise<EnumsApi> {
	cached ??= build();
	return cached;
}

async function build(): Promise<EnumsApi> {
	const scope = await loadScope();
	const module = scope.model.objectsByPath.get('oxigram.enums');
	if (module === undefined) throw new Error('oxigram.enums is not in the API reference');

	const enums = module.members
		.filter((doc) => doc.kind === 'class' && !INTERNAL.has(doc.name) && !doc.name.startsWith('_'))
		.map((doc) => ({
			name: doc.name,
			doc,
			// Its own members: the inherited ones are str's and Enum's methods.
			members: doc.members.filter((member) => member.kind === 'attribute' && member.inheritedFrom === undefined),
		}))
		.sort((a, b) => a.name.localeCompare(b.name));
	return { scope, enums, byName: new Map(enums.map((e) => [e.name, e])) };
}

/** The page of an enum. */
export function enumHref(name: string): string {
	return `/docs/enums/${name}/`;
}

/**
 * An enum member's value as Python would print it, `'private'` for
 * ChatType.PRIVATE. AutoName's `auto()` is the lowercased member name.
 */
export function memberValue(member: DocObject): string | undefined {
	const value = (member.object as { value?: unknown }).value;
	if (typeof value === 'string') return value;
	// `auto()`, the only call the enums use.
	if ((value as { cls?: string } | undefined)?.cls === 'ExprCall') return `'${member.name.toLowerCase()}'`;
	return undefined;
}
