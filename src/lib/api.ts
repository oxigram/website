// What the pages under /docs/client/ and /docs/bound-methods/ share: the API
// model the reference pages render (starlight-pydocs), and how a docstring's
// summary and an object's Markdown are drawn from it.
import context from 'virtual:starlight-pydocs/context';
import { createRenderScope, type RenderScope } from 'starlight-pydocs/render';
// starlight-pydocs renders its own `.md` pages with this, but doesn't export
// it; an object is rendered here as a page holding only that object.
import { renderPageMarkdown } from '../../node_modules/starlight-pydocs/lib/markdown-doc.ts';
import { groupMembers } from '../../node_modules/starlight-pydocs/lib/model.ts';

/** The pydocs package base the reference is generated at (astro.config.ts). */
export const API_BASE = 'docs/api/oxigram';

export type DocObject = RenderScope['model']['root'];
export type { RenderScope };

let scope: Promise<RenderScope> | undefined;

/** The render scope of the oxigram API reference. */
export function loadScope(): Promise<RenderScope> {
	scope ??= createRenderScope(context, API_BASE);
	return scope;
}

// pydocs' `summary` is the docstring's first line, which cuts a wrapped
// sentence short; these pages show the whole first paragraph.
function firstParagraph(doc: DocObject): string {
	const raw = doc.docstring?.value ?? doc.summary;
	return raw.trim().split(/\n\s*\n/, 1)[0].replace(/\s+/g, ' ');
}

/** The first paragraph of a docstring as plain text, for page descriptions. */
export function summaryText(doc: DocObject): string {
	return firstParagraph(doc)
		.replace(/:(?:py:)?[a-z]+:`~?(?:[\w.]+\.)?([^`]+?)`/g, '$1')
		.replace(/``?([^`]+)``?/g, '$1');
}

const escape = (text: string) =>
	text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The first paragraph of a docstring as HTML, with its code spans and roles as code. */
export function summaryHtml(doc: DocObject): string {
	return escape(firstParagraph(doc))
		.replace(/:(?:py:)?[a-z]+:`~([\w.]+)`/g, (_, path: string) => `<code>${path.split('.').pop()}</code>`)
		.replace(/:(?:py:)?[a-z]+:`([^`]+)`/g, '<code>$1</code>')
		.replace(/``([^`]+)``|`([^`]+)`/g, (_, a?: string, b?: string) => `<code>${a ?? b}</code>`);
}

/**
 * One object as Markdown, under its own title instead of its dotted path. With
 * `members: false`, a class without its members (the Client page lists those);
 * with a list, only those members.
 */
export function objectMarkdown(
	doc: DocObject,
	title: string,
	{ members = true }: { members?: boolean | DocObject[] } = {},
): string {
	const kept = members === true ? doc.members : members === false ? [] : members;
	const object = kept === doc.members ? doc : { ...doc, members: kept, groups: groupMembers(kept, 'class') };
	const page = { object, children: [] } as unknown as Parameters<typeof renderPageMarkdown>[0];
	return renderPageMarkdown(page, { includeSource: true }).replace(/^# .*\n/, `# ${title}\n`);
}

/** A Markdown response, for the pages' `.md` twins. */
export function markdownResponse(body: string): Response {
	return new Response(body, { headers: { 'content-type': 'text/markdown; charset=utf-8' } });
}
