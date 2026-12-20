// oxigram.filters, read from the API model, for /docs/filters/: the ready-made
// filters, the ones that take arguments, and what makes a custom one.
import { loadScope, type DocObject, type RenderScope } from './api';

export interface FiltersApi {
	scope: RenderScope;
	/** Ready-made filters: `filters.text`, `filters.private`, … */
	simple: DocObject[];
	/** Filters built from arguments: `filters.command("start")`, `filters.user(…)`, … */
	parametrized: DocObject[];
	/** `create()` and the `Filter` base, for custom filters. */
	custom: DocObject[];
}

// What `&`, `|` and `~` build, and a constant `create()` uses: the operators
// are what a bot writes.
const INTERNAL = new Set(['AndFilter', 'OrFilter', 'InvertFilter', 'CUSTOM_FILTER_NAME']);
const CUSTOM = new Set(['create', 'Filter']);

let cached: Promise<FiltersApi> | undefined;

export function loadFilters(): Promise<FiltersApi> {
	cached ??= build();
	return cached;
}

async function build(): Promise<FiltersApi> {
	const scope = await loadScope();
	const module = scope.model.objectsByPath.get('oxigram.filters');
	if (module === undefined) throw new Error('oxigram.filters is not in the API reference');
	const members = module.members
		.filter((doc) => !INTERNAL.has(doc.name) && !doc.name.startsWith('_'))
		.sort((a, b) => a.name.localeCompare(b.name));
	return {
		scope,
		simple: members.filter((doc) => doc.kind === 'attribute'),
		parametrized: members.filter((doc) => doc.kind !== 'attribute' && !CUSTOM.has(doc.name)),
		custom: members.filter((doc) => CUSTOM.has(doc.name)),
	};
}
