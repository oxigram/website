// oxigram.raw, for the pages under /docs/raw/. Its classes are built at
// runtime from the TL schema the native core bundles, so they aren't in the
// API dump: the schema is read here from the files the core includes
// (src/tl/api.tl and src/tl/mtproto.tl in oxigram's repository), at the
// release documented (astro.config.ts). They are parsed as grammers'
// tl-parser parses them, and grouped as oxigram.raw.core groups them.
//
// The schema has no descriptions. Those come from gotd/getdoc, which scrapes
// Telegram's pages on core.telegram.org: what each function, constructor,
// type and parameter is, and the errors each function can return. Telegram
// documents its latest public layer, so what's newer has no description.
import { readFile } from 'node:fs/promises';
import { crc32 } from 'node:zlib';

// gotd/getdoc's scrape of core.telegram.org, at a fixed commit so a build
// doesn't change under a release. To update it, point this at a newer commit
// of https://github.com/gotd/getdoc (its _schema/latest.json).
const DOCS_URL =
	'https://raw.githubusercontent.com/gotd/getdoc/63c76bf52466fbe3044dab142d99ffa4c4ea7f46/_schema/latest.json';

export type Category = 'functions' | 'types';

/** A description from Telegram's docs: paragraphs, whose ¹ ² … markers are its links. */
export interface Doc {
	paragraphs: string[];
	links: string[];
}

export interface TlError {
	code: number;
	/** `PEER_ID_INVALID` */
	type: string;
	description: string;
}

export interface TlParam {
	/** The keyword argument: TL's `self` is `is_self`, as in Pyrogram. */
	name: string;
	/** Its name in the schema. */
	tlName: string;
	/** Its TL type, `Vector<InputUser>`. */
	type: string;
	/** The flags field and bit that make it optional, `['flags', 3]`. */
	flag?: [string, number];
	doc?: Doc;
}

export interface TlDefinition {
	kind: 'function' | 'constructor';
	category: Category;
	/** `messages.sendMessage` */
	full: string;
	/** `['messages']`, `[]` for the root namespace. */
	namespace: string[];
	/** The Python class name, `SendMessage`: the TL name with its first letter capitalized. */
	className: string;
	/** What it's called on its page: `messages.SendMessage`. */
	title: string;
	/** Where it's imported from: `functions.messages.SendMessage`, under oxigram.raw. */
	path: string;
	href: string;
	id: number;
	/** What it's passed, without the flags words, which are computed. */
	params: TlParam[];
	/** A constructor's TL type, or what a function returns. */
	type: string;
	doc?: Doc;
	/** The errors Telegram documents for a function. */
	errors: TlError[];
}

/** A boxed TL type, `InputPeer`, and the constructors that build it. */
export interface TlType {
	kind: 'type';
	/** `InputPeer`, `messages.Dialogs` */
	name: string;
	namespace: string[];
	href: string;
	/** The constructors, in schema order. */
	constructors: TlDefinition[];
	/** The functions that return it, or a vector of it. */
	returnedBy: TlDefinition[];
	doc?: Doc;
}

/** The page listing one namespace's functions, or its types and their constructors. */
export type RawIndex = {
	kind: 'index';
	/** `functions/messages` */
	path: string;
	href: string;
	/** `raw.functions.messages` */
	title: string;
	/** The namespace, `messages`, or `(root)`. */
	label: string;
	namespace: string[];
} & ({ category: 'functions'; functions: TlDefinition[] } | { category: 'types'; types: TlType[] });

export type RawPage = RawIndex | TlDefinition | TlType;

export interface RawApi {
	layer: number;
	/** The layer Telegram's docs describe. */
	docsLayer: number;
	functions: TlDefinition[];
	constructors: TlDefinition[];
	types: TlType[];
	indexes: RawIndex[];
	/** The page of a boxed type, a constructor or a function, by TL name. */
	href: (tlName: string) => string | undefined;
	/** The index listing a page, and the pages before and after it there. */
	placeOf: (page: TlDefinition | TlType) => { index: RawIndex; prev?: TlDefinition | TlType; next?: TlDefinition | TlType };
	/** Every page under /docs/raw/ but the overview, by its path there (`functions/messages/SendMessage`). */
	pages: Map<string, RawPage>;
}

// Set in astro.config.ts: a directory on disk, or the release's files on GitHub.
const source = import.meta.env.OXIGRAM_TL;

const FILES = ['api.tl', 'mtproto.tl'];

async function readSchema(file: string): Promise<string> {
	if ('dir' in source) return readFile(`${source.dir}/${file}`, 'utf8');
	const res = await fetch(`${source.url}/${file}`);
	if (!res.ok) throw new Error(`Can't fetch ${source.url}/${file} (${res.status})`);
	return res.text();
}

// grammers' remove_tl_comments: from `//` to the end of the line.
const removeComments = (text: string) => text.replace(/\/\/[^\n]*/g, '');

// grammers' infer_id, for the definitions that don't give their id.
function inferId(definition: string): number {
	let repr = definition
		.replaceAll(':bytes ', ': string')
		.replaceAll('?bytes ', '? string')
		.replaceAll('<', ' ')
		.replaceAll('>', '')
		.replaceAll('{', '')
		.replaceAll('}', '');
	for (let pos = repr.indexOf('?true'); pos !== -1; pos = repr.indexOf('?true')) {
		const space = Math.max(repr.lastIndexOf(' ', pos - 1), 0);
		repr = repr.slice(0, space) + repr.slice(pos + '?true'.length);
	}
	return crc32(repr) >>> 0;
}

type Parsed = Omit<TlDefinition, 'href' | 'doc' | 'errors'>;

/**
 * One definition, or undefined for those grammers doesn't implement (the
 * built-in types: `int ? = Int`, `vector … # [ t ] = Vector t`), which the
 * core skips.
 */
function parseDefinition(definition: string, category: Category): Parsed | undefined {
	const eq = definition.indexOf('=');
	if (eq === -1) throw new Error(`TL definition without a type: ${definition}`);
	const left = definition.slice(0, eq).trim();
	const type = definition.slice(eq + 1).trim();
	const [head, ...words] = left.split(/\s+/);
	const [nameWithNs, idText] = head.split('#');
	const parts = nameWithNs.split('.');
	const name = parts.pop()!;
	const namespace = parts;

	const params: TlParam[] = [];
	for (const word of words) {
		if (word.startsWith('{')) continue; // {X:Type}, a generic's declaration
		const colon = word.indexOf(':');
		if (colon === -1) return undefined; // a built-in type
		const tlName = word.slice(0, colon);
		let paramType = word.slice(colon + 1);
		if (paramType === '#') continue; // a flags word, computed from the optional params
		let flag: [string, number] | undefined;
		const question = paramType.indexOf('?');
		if (question !== -1) {
			const [field, bit] = paramType.slice(0, question).split('.');
			flag = [field, Number(bit)];
			paramType = paramType.slice(question + 1);
		}
		params.push({ name: tlName === 'self' ? 'is_self' : tlName, tlName, type: paramType, flag });
	}

	const className = name.slice(0, 1).toUpperCase() + name.slice(1);
	return {
		kind: category === 'functions' ? 'function' : 'constructor',
		category,
		full: nameWithNs,
		namespace,
		className,
		title: [...namespace, className].join('.'),
		path: [category, ...namespace, className].join('.'),
		id: idText === undefined ? inferId(definition) : parseInt(idText, 16),
		params,
		type,
	};
}

// grammers' TlIterator: definitions end at `;`, and `---functions---` or
// `---types---` switch the category of those after it.
function* parseFile(text: string): Generator<Parsed> {
	let category: Category = 'types';
	for (let chunk of removeComments(text).split(';')) {
		chunk = chunk.trim();
		if (chunk === '') continue;
		if (chunk.startsWith('---functions---')) {
			category = 'functions';
			chunk = chunk.slice('---functions---'.length).trim();
		} else if (chunk.startsWith('---types---')) {
			category = 'types';
			chunk = chunk.slice('---types---'.length).trim();
		}
		if (chunk === '') continue;
		const definition = parseDefinition(chunk, category);
		if (definition !== undefined) yield definition;
	}
}

// What gotd/getdoc's JSON holds, as far as it's read here.
interface DocEntry {
	/** Paragraphs; a parameter's is one string. */
	description?: string[] | string;
	links?: string[];
}
interface DocsJson {
	index: { layer: number };
	methods: Record<string, DocEntry & { parameters?: Record<string, DocEntry>; errors?: TlError[] }>;
	constructors: Record<string, DocEntry & { fields?: Record<string, DocEntry> }>;
	types: Record<string, DocEntry>;
}

async function readDocs(): Promise<DocsJson> {
	const res = await fetch(DOCS_URL);
	if (!res.ok) throw new Error(`Can't fetch Telegram's API descriptions from ${DOCS_URL} (${res.status})`);
	return res.json();
}

// Own keys only: a TL name could be an Object.prototype key.
const own = <T>(record: Record<string, T> | undefined, key: string): T | undefined =>
	record && Object.hasOwn(record, key) ? record[key] : undefined;

function toDoc(entry: DocEntry | undefined): Doc | undefined {
	const paragraphs = [entry?.description ?? []].flat().map((p) => p.trim()).filter(Boolean);
	return paragraphs.length > 0 ? { paragraphs, links: entry?.links ?? [] } : undefined;
}

/** `Vector<User>` -> `User`, the type a vector holds. */
export function elementType(type: string): string {
	const match = type.match(/^[Vv]ector<(.+)>$/);
	return match ? elementType(match[1]) : type;
}

const nsKey = (namespace: string[]) => namespace.join('.');
const nsPath = (namespace: string[]) => namespace.map((part) => `${part}/`).join('');

let cached: Promise<RawApi> | undefined;

export function loadRaw(): Promise<RawApi> {
	cached ??= build();
	return cached;
}

async function build(): Promise<RawApi> {
	const [texts, docs] = await Promise.all([Promise.all(FILES.map(readSchema)), readDocs()]);
	const layer = Number(texts[0].match(/\/\/\s*LAYER\s+(\d+)/)?.[1]);

	// By full name, a later definition replacing an earlier one, as the core's
	// index does. Everything stays in schema order.
	const byFull = new Map<string, Parsed>();
	for (const text of texts) for (const definition of parseFile(text)) byFull.set(definition.full, definition);

	const definitions: TlDefinition[] = [...byFull.values()].map((d) => {
		const method = d.category === 'functions' ? own(docs.methods, d.full) : undefined;
		const constructor = d.category === 'types' ? own(docs.constructors, d.full) : undefined;
		const entry = method ?? constructor;
		const paramDocs = method?.parameters ?? constructor?.fields;
		return {
			...d,
			href: `/docs/raw/${d.category}/${nsPath(d.namespace)}${d.className}/`,
			params: d.params.map((p) => ({ ...p, doc: toDoc(own(paramDocs, p.tlName)) })),
			doc: toDoc(entry),
			errors: method?.errors ?? [],
		};
	});
	const functions = definitions.filter((d) => d.category === 'functions');
	const constructors = definitions.filter((d) => d.category === 'types');

	const typesByName = new Map<string, TlType>();
	for (const constructor of constructors) {
		let type = typesByName.get(constructor.type);
		if (type === undefined) {
			const parts = constructor.type.split('.');
			const name = parts.pop()!;
			type = {
				kind: 'type',
				name: constructor.type,
				namespace: parts,
				href: `/docs/raw/base/${nsPath(parts)}${name}/`,
				constructors: [],
				returnedBy: [],
				doc: toDoc(own(docs.types, constructor.type)),
			};
			typesByName.set(constructor.type, type);
		}
		type.constructors.push(constructor);
	}
	for (const fn of functions) typesByName.get(elementType(fn.type))?.returnedBy.push(fn);
	const types = [...typesByName.values()];

	// The namespaces, root first, then by name.
	const namespaces = (items: { namespace: string[] }[]) =>
		[...new Set(items.map((item) => nsKey(item.namespace)))].sort();
	const indexes: RawIndex[] = [];
	for (const category of ['functions', 'types'] as const) {
		for (const ns of namespaces(category === 'functions' ? functions : types)) {
			const namespace = ns ? ns.split('.') : [];
			const path = [category, ...namespace].join('/');
			const base = {
				kind: 'index' as const,
				path,
				href: `/docs/raw/${path}/`,
				title: ['raw', category, ...namespace].join('.'),
				label: ns || '(root)',
				namespace,
			};
			indexes.push(
				category === 'functions'
					? { ...base, category, functions: functions.filter((fn) => nsKey(fn.namespace) === ns) }
					: { ...base, category, types: types.filter((type) => nsKey(type.namespace) === ns) },
			);
		}
	}

	const pages = new Map<string, RawPage>();
	const add = (page: RawPage) => {
		const path = page.href.slice('/docs/raw/'.length, -1);
		if (pages.has(path)) throw new Error(`Two raw API pages at ${page.href}`);
		pages.set(path, page);
	};
	for (const page of [...indexes, ...definitions, ...types]) add(page);

	const hrefs = new Map<string, string>();
	for (const d of definitions) hrefs.set(d.full, d.href);
	for (const type of types) hrefs.set(type.name, type.href);

	// Where each page is listed: a function in its namespace; a constructor
	// and its type where the type is (a constructor's namespace can differ).
	const places = new Map<TlDefinition | TlType, { index: RawIndex; order: (TlDefinition | TlType)[] }>();
	for (const index of indexes) {
		const order = index.category === 'functions' ? index.functions : index.types.flatMap((t) => [t, ...t.constructors]);
		for (const page of order) places.set(page, { index, order });
	}

	return {
		layer,
		docsLayer: docs.index.layer,
		functions,
		constructors,
		types,
		indexes,
		pages,
		href: (name) => hrefs.get(name),
		placeOf: (page) => {
			const { index, order } = places.get(page)!;
			const at = order.indexOf(page);
			return { index, prev: order[at - 1], next: order[at + 1] };
		},
	};
}

/** A constructor's or function's id as Pyrogram prints it, `0x7f3b18ea`. */
export const hexId = (id: number) => `0x${id.toString(16).padStart(8, '0')}`;

/** The required parameters, then the optional ones, each in schema order. */
export const sortedParams = (d: TlDefinition) => [
	...d.params.filter((p) => p.flag === undefined),
	...d.params.filter((p) => p.flag !== undefined),
];

/** Telegram's page for a function, constructor or type. */
export const telegramHref = (page: TlDefinition | TlType) =>
	`https://core.telegram.org/${page.kind === 'function' ? 'method' : page.kind}/${'full' in page ? page.full : page.name}`;

const SCALARS: Record<string, string> = {
	int: 'int',
	long: 'int',
	int128: 'int',
	int256: 'int',
	double: 'float',
	string: 'str',
	bytes: 'bytes',
	Bool: 'bool',
	true: 'bool',
};

/** A piece of a Python type: text, or a TL type to link. */
export type TypePart = { text: string } | { text: string; tl: string };

/**
 * A TL type as the Python value it's passed or returned as, in parts:
 * `Vector<InputUser>` is `list[` `InputUser` `]`. `!X` (a query a wrapper
 * function runs) and `X` (what that query returns) are generic.
 */
export function pythonType(type: string): TypePart[] {
	const vector = type.match(/^[Vv]ector<(.+)>$/);
	if (vector) return [{ text: 'list[' }, ...pythonType(vector[1]), { text: ']' }];
	if (type in SCALARS) return [{ text: SCALARS[type] }];
	if (type === '!X' || type === 'X' || type === 'Object') return [{ text: 'TLObject' }];
	return [{ text: type, tl: type }];
}

// --- Descriptions -----------------------------------------------------------

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const MARKER = /[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g;
const markerNumber = (marker: string) => Number([...marker].map((c) => SUPERSCRIPTS.indexOf(c)).join(''));

const escape = (text: string) =>
	text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A link of Telegram's docs, sent to this site's page when it's one of the schema's. */
function linkHref(api: RawApi, url: string): string {
	const match = url.match(/^https:\/\/core\.telegram\.org\/(?:method|constructor|type)\/([\w.]+)$/);
	return (match && api.href(match[1])) || url;
}

/** One paragraph as HTML, each ¹ marker a link. */
export function paragraphHtml(api: RawApi, paragraph: string, links: string[]): string {
	return escape(paragraph).replace(MARKER, (marker) => {
		const n = markerNumber(marker);
		const url = links[n - 1];
		return url ? `<sup><a href="${escape(linkHref(api, url))}">${n}</a></sup>` : marker;
	});
}

/** One paragraph as Markdown, each ¹ marker a link. */
export function paragraphMarkdown(api: RawApi, paragraph: string, links: string[]): string {
	return paragraph.replace(MARKER, (marker) => {
		const n = markerNumber(marker);
		const url = links[n - 1];
		return url ? `[${marker}](${mdHref(linkHref(api, url))})` : marker;
	});
}

/** A description's first sentence, as plain text, for lists and page descriptions. */
export function summaryText(doc: Doc | undefined): string {
	const first = doc?.paragraphs[0]?.replace(MARKER, '').replace(/\s*»/g, '') ?? '';
	return first.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? first;
}

/** A description's first sentence as HTML, its markers dropped. */
export const summaryHtml = (doc: Doc | undefined) => escape(summaryText(doc));

// --- Markdown ---------------------------------------------------------------

// The `.md` twins of the pages link to `.md` pages too.
const mdHref = (href: string) => (href.startsWith('/') ? href.replace(/\/$/, '.md') : href);

function typeMarkdown(api: RawApi, type: string, optional = false): string {
	const text = pythonType(type)
		.map((part) => part.text)
		.join('');
	const orNone = optional && type !== 'true' ? ' | None' : '';
	const target = elementType(type);
	const href = target in SCALARS ? undefined : api.href(target);
	return href ? `[\`${text}${orNone}\`](${mdHref(href)})` : `\`${text}${orNone}\``;
}

const docMarkdown = (api: RawApi, doc: Doc | undefined) =>
	doc ? doc.paragraphs.map((p) => paragraphMarkdown(api, p, doc.links)).join('\n\n') : undefined;

const listItem = (api: RawApi, page: TlDefinition | TlType, label: string) => {
	const summary = summaryText(page.doc);
	return `- [\`${label}\`](${mdHref(page.href)})${summary ? `: ${summary}` : ''}`;
};

/** A page under /docs/raw/ as Markdown. */
export function rawPageMarkdown(api: RawApi, page: RawPage): string {
	const parts: (string | undefined)[] = [];
	if (page.kind === 'index') {
		parts.push(`# ${page.title}`);
		if (page.category === 'functions') {
			parts.push(`Import from \`oxigram.${page.title}\` and run with \`Client.invoke\`.`);
			parts.push(page.functions.map((fn) => listItem(api, fn, fn.className)).join('\n'));
		} else {
			parts.push(`The constructors of \`oxigram.${page.title}\`, under the type each builds.`);
			for (const type of page.types) {
				parts.push(`## [${type.name}](${mdHref(type.href)})`);
				parts.push(type.constructors.map((c) => listItem(api, c, c.title)).join('\n'));
			}
		}
	} else if (page.kind === 'type') {
		parts.push(`# ${page.name}`, docMarkdown(api, page.doc));
		parts.push(
			`A TL type, not a class: pass any of its constructors where it's expected. [Telegram's docs](${telegramHref(page)})`,
		);
		parts.push('## Constructors', page.constructors.map((c) => listItem(api, c, c.title)).join('\n'));
		if (page.returnedBy.length > 0) {
			parts.push('## Returned by', page.returnedBy.map((fn) => listItem(api, fn, fn.title)).join('\n'));
		}
	} else {
		parts.push(`# ${page.title}`, docMarkdown(api, page.doc));
		const meta = [`\`oxigram.raw.${page.path}\``, `ID \`${hexId(page.id)}\``];
		meta.push(`${page.kind === 'function' ? 'returns' : 'builds'} ${typeMarkdown(api, page.type)}`);
		meta.push(`[Telegram's docs](${telegramHref(page)})`);
		parts.push(meta.join(' · '));
		const params = sortedParams(page).map((p) => {
			const doc = p.doc ? `: ${p.doc.paragraphs.map((t) => paragraphMarkdown(api, t, p.doc!.links)).join(' ')}` : '';
			return `- \`${p.name}\` ${typeMarkdown(api, p.type, p.flag !== undefined)}${p.flag ? ' (optional)' : ''}${doc}`;
		});
		parts.push('## Parameters', params.length > 0 ? params.join('\n') : 'None.');
		if (page.errors.length > 0) {
			parts.push(
				'## Errors',
				page.errors.map((e) => `- ${e.code} \`${e.type}\`: ${e.description}`).join('\n'),
			);
		}
	}
	return parts.filter(Boolean).join('\n\n') + '\n';
}
