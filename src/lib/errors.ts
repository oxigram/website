// oxigram.errors, read from the API model, for /docs/errors/: the exceptions a
// handler raises to steer dispatch, and Telegram's RPC errors by code.
import { loadScope, type DocObject, type RenderScope } from './api';

export interface RpcError {
	name: string;
	/** Telegram's id for it, `PEER_ID_INVALID`. */
	id: string;
	message: string;
	path: string;
}

export interface RpcErrorFamily {
	/** `BadRequest` */
	name: string;
	code: number;
	/** `Bad Request` */
	title: string;
	doc: DocObject;
	errors: RpcError[];
}

export interface ErrorsApi {
	scope: RenderScope;
	/** StopPropagation, ContinuePropagation, StopTransmission, OxigramError. */
	exceptions: DocObject[];
	rpcError: DocObject | undefined;
	families: RpcErrorFamily[];
}

type RawClass = {
	bases?: { name?: string }[];
	members?: Record<string, { value?: string }>;
};

// A Python string literal as the dump gives it ("'PEER_ID_INVALID'"), unquoted.
function literal(value: string | undefined): string {
	if (value === undefined) return '';
	const match = value.match(/^(['"])([\s\S]*)\1$/);
	return match ? match[2].replace(/\\(['"\\])/g, '$1') : value;
}

let cached: Promise<ErrorsApi> | undefined;

export function loadErrors(): Promise<ErrorsApi> {
	cached ??= build();
	return cached;
}

async function build(): Promise<ErrorsApi> {
	const scope = await loadScope();
	const module = scope.model.objectsByPath.get('oxigram.errors');
	if (module === undefined) throw new Error('oxigram.errors is not in the API reference');
	const rpcModule = scope.model.objectsByPath.get('oxigram.rpc_error');
	const classes = module.members.filter((doc) => doc.kind === 'class');

	const families = new Map<string, RpcErrorFamily>();
	for (const doc of rpcModule?.members ?? []) {
		if (doc.kind !== 'class' || doc.name === 'RPCError') continue;
		const raw = doc.object as RawClass;
		families.set(doc.name, {
			name: doc.name,
			code: Number(raw.members?.CODE?.value),
			title: literal(raw.members?.NAME?.value),
			doc,
			errors: [],
		});
	}
	for (const doc of classes) {
		if (!doc.canonicalPath.startsWith('oxigram._rpc_errors.')) continue;
		const raw = doc.object as RawClass;
		const family = families.get(raw.bases?.[0]?.name ?? '');
		family?.errors.push({
			name: doc.name,
			id: literal(raw.members?.ID?.value),
			message: literal(raw.members?.MESSAGE?.value),
			path: doc.path,
		});
	}

	return {
		scope,
		exceptions: ['StopPropagation', 'ContinuePropagation', 'StopTransmission', 'OxigramError'].flatMap(
			(name) => classes.find((doc) => doc.name === name) ?? [],
		),
		rpcError: rpcModule?.members.find((doc) => doc.name === 'RPCError'),
		families: [...families.values()].sort((a, b) => a.code - b.code),
	};
}
