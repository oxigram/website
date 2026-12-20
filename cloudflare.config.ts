import { bindings, defineConfig } from 'cf/config';
import * as entrypoint from '@astrojs/cloudflare/entrypoints/server' with { type: 'cf-worker' };

export default defineConfig({
	// Amano LLC, the account that owns the oxigram.dev zone
	accountId: '2875c53d30c9f7f6a21631c412df5dad',
	worker: {
		name: 'oxigram-website',
		compatibilityDate: '2026-12-16',
		compatibilityFlags: ['global_fetch_strictly_public'],
		entrypoint,
		domains: ['oxigram.dev'],
		env: {
			ASSETS: bindings.assets(),
		},
		observability: {
			enabled: true,
		},
	},
});
