// Where each documented object lives on this site. starlight-pydocs links a
// docstring's cross-references (`:class:`Message``, `:meth:`Client.send_photo``)
// and annotations to its own module pages, at the object's dotted path; the
// middleware (src/middleware.ts) sends each to the page that documents it here.
import { loadScope } from './api';
import { boundMethodHref, loadBoundMethods } from './bound-methods';
import { loadClientApi, methodHref } from './client';
import { enumHref, loadEnums } from './enums';
import { loadTypes, typeHref } from './types';
import { loadUpdates, updateHref } from './updates';

export type Resolve = (dottedPath: string) => string | undefined;

let cached: Promise<Resolve> | undefined;

/** A function from a documented dotted path to its page on this site. */
export function loadLinks(): Promise<Resolve> {
	cached ??= build();
	return cached;
}

async function build(): Promise<Resolve> {
	const [scope, client, bound, types, enums, updates] = await Promise.all([
		loadScope(),
		loadClientApi(),
		loadBoundMethods(),
		loadTypes(),
		loadEnums(),
		loadUpdates(),
	]);
	const clientMethods = new Set(client.methods.map((m) => m.name));
	const decoratorOf = new Map(updates.updates.map((u) => [u.handler, u.decorator]));
	const errors = scope.model.objectsByPath.get('oxigram.errors');
	const errorNames = new Set(errors?.members.map((doc) => doc.name));
	const rpcErrorNames = new Set(scope.model.objectsByPath.get('oxigram.rpc_error')?.members.map((doc) => doc.name));

	return (path) => {
		const parts = path.split('.');
		if (parts[0] !== 'oxigram') return undefined;
		let rest = parts.slice(1);
		const [first, second, third] = rest;

		// Client: oxigram.Client.x, oxigram.client.Client.x
		if (first === 'client' && second === 'Client') rest = rest.slice(1);
		if (rest[0] === 'Client') {
			const name = rest[1];
			if (name === undefined) return '/docs/client/';
			if (clientMethods.has(name)) return methodHref(name);
			if (name.startsWith('on_')) return updateHref(name);
			return '/docs/client/';
		}
		if (first === 'compose' || first === 'idle' || (first === 'client' && (second === 'compose' || second === 'idle'))) {
			return `/docs/client/#oxigram.${first === 'client' ? second : first}`;
		}

		if (first === 'types') {
			// oxigram.types.Message.x (re-export) or oxigram.types.message.Message.x
			const at = second !== undefined && /^[A-Z]/.test(second) ? 1 : 2;
			const type = types.byName.get(rest[at] ?? '');
			if (type === undefined) return '/docs/types/';
			const member = rest[at + 1];
			if (member === undefined) return typeHref(type.name);
			const method = bound.byPath.get(`${type.doc.path}.${member}`);
			return method ? boundMethodHref(method.slug) : `${typeHref(type.name)}#${type.doc.path}.${member}`;
		}

		if (first === 'enums') {
			const e = second === undefined ? undefined : enums.byName.get(second);
			if (e === undefined) return '/docs/enums/';
			return third === undefined ? enumHref(e.name) : `${enumHref(e.name)}#${e.doc.path}.${third}`;
		}

		if (first === 'filters') return second === undefined ? '/docs/filters/' : `/docs/filters/#oxigram.filters.${second}`;

		if (first === 'handlers') {
			const name = rest.find((part) => /^[A-Z]/.test(part));
			if (name === undefined || name === 'Handler') return '/docs/updates/#handler';
			const decorator = decoratorOf.get(name);
			return decorator === undefined ? '/docs/updates/' : updateHref(decorator);
		}

		// oxigram.StopPropagation, oxigram.errors.X, oxigram.rpc_error.X
		const errorName = first === 'errors' || first === 'rpc_error' ? second : first;
		if (first === 'errors' || first === 'rpc_error' || (first !== undefined && errorNames.has(first))) {
			if (errorName === undefined) return '/docs/errors/';
			// RPCError and the code families are documented at their definition.
			const module = rpcErrorNames.has(errorName) ? 'rpc_error' : 'errors';
			const member = first === 'errors' || first === 'rpc_error' ? third : second;
			const anchor = `oxigram.${module}.${errorName}${member && module === 'rpc_error' ? `.${member}` : ''}`;
			return `/docs/errors/#${anchor}`;
		}

		return undefined;
	};
}
