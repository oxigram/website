// The Types, Enums and Raw API sidebar groups list what the API dump and the
// TL schema hold, which astro.config.ts doesn't have, so their entries are
// filled in here, one per page (src/pages/docs/types/, src/pages/docs/enums/,
// src/pages/docs/raw/), and prev/next follow.
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { enumHref, loadEnums } from './lib/enums';
import { loadRaw, type RawIndex } from './lib/raw';
import { loadTypes, typeHref } from './lib/types';

type Entry = App.Locals['starlightRoute']['sidebar'][number];
type Link = Extract<Entry, { type: 'link' }>;

const link = (label: string, href: string, current: string): Link => ({
	type: 'link',
	label,
	href,
	isCurrent: href === current,
	badge: undefined,
	attrs: {},
});

const group = (label: string, entries: Entry[]): Entry => ({
	type: 'group',
	label,
	badge: undefined,
	collapsed: !flatten(entries).some((e) => e.isCurrent),
	entries,
});

function flatten(entries: Entry[]): Link[] {
	return entries.flatMap((entry) => (entry.type === 'link' ? [entry] : flatten(entry.entries)));
}

export const onRequest = defineRouteMiddleware(async (context) => {
	const route = context.locals.starlightRoute;
	const current = context.url.pathname.endsWith('/') ? context.url.pathname : `${context.url.pathname}/`;
	const [{ categories }, { enums }, raw] = await Promise.all([loadTypes(), loadEnums(), loadRaw()]);
	// A raw function, constructor or type has no sidebar entry: the index
	// listing it stands in, and prev/next go through that index.
	const rawPage = current.startsWith('/docs/raw/') ? raw.pages.get(current.slice('/docs/raw/'.length, -1)) : undefined;
	const rawPlace = rawPage && rawPage.kind !== 'index' ? raw.placeOf(rawPage) : undefined;
	const sidebarCurrent = rawPlace?.index.href ?? current;
	const rawLinks = (category: RawIndex['category']) =>
		raw.indexes
			.filter((index) => index.category === category)
			.map((index) => link(index.label, index.href, sidebarCurrent));

	route.sidebar = route.sidebar.map((entry): Entry => {
		if (entry.type !== 'group') return entry;
		if (entry.label === 'Types') {
			return {
				...entry,
				entries: [
					link('Overview', '/docs/types/', current),
					...categories.map((category) => {
						const entries = category.types.map((type) => link(type.name, typeHref(type.name), current));
						return {
							type: 'group' as const,
							label: category.label,
							badge: undefined,
							collapsed: !entries.some((e) => e.isCurrent),
							entries,
						};
					}),
				],
			};
		}
		if (entry.label === 'Enums') {
			return {
				...entry,
				entries: [
					link('Overview', '/docs/enums/', current),
					...enums.map((e) => link(e.name, enumHref(e.name), current)),
				],
			};
		}
		if (entry.label === 'Raw API') {
			return {
				...entry,
				entries: [
					link('Overview', '/docs/raw/', current),
					group('Functions', rawLinks('functions')),
					group('Types', rawLinks('types')),
				],
			};
		}
		return entry;
	});

	if (rawPlace) {
		const sibling = (page: typeof rawPlace.prev) =>
			page && link(page.kind === 'type' ? page.name : page.title, page.href, current);
		route.pagination.prev = sibling(rawPlace.prev) ?? link(rawPlace.index.title, rawPlace.index.href, current);
		route.pagination.next = sibling(rawPlace.next);
		return;
	}
	const links = flatten(route.sidebar);
	const index = links.findIndex((entry) => entry.isCurrent);
	if (index !== -1) {
		route.pagination.prev = links[index - 1];
		route.pagination.next = links[index + 1];
	}
});
