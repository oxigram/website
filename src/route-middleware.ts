// The Types and Enums sidebar groups list what the API dump holds, which
// astro.config.ts doesn't have, so their entries are filled in here, one per
// page (src/pages/docs/types/, src/pages/docs/enums/), and prev/next follow.
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { enumHref, loadEnums } from './lib/enums';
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

function flatten(entries: Entry[]): Link[] {
	return entries.flatMap((entry) => (entry.type === 'link' ? [entry] : flatten(entry.entries)));
}

export const onRequest = defineRouteMiddleware(async (context) => {
	const route = context.locals.starlightRoute;
	const current = context.url.pathname.endsWith('/') ? context.url.pathname : `${context.url.pathname}/`;
	const [{ categories }, { enums }] = await Promise.all([loadTypes(), loadEnums()]);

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
		return entry;
	});

	const links = flatten(route.sidebar);
	const index = links.findIndex((entry) => entry.isCurrent);
	if (index !== -1) {
		route.pagination.prev = links[index - 1];
		route.pagination.next = links[index + 1];
	}
});
