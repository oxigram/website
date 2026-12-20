import { defineConfig } from 'cf/config';

export default defineConfig({
	// Amano LLC, the account that owns the oxigram.dev zone
	accountId: '2875c53d30c9f7f6a21631c412df5dad',
	worker: {
		name: 'oxigram-website',
		compatibilityDate: '2026-12-16',
		domains: ['oxigram.dev'],
		// No entrypoint: the Worker only serves the static site in dist/.
		assets: {
			// Unmatched URLs get the 404.html that Starlight builds.
			notFoundHandling: '404-page',
		},
		observability: {
			enabled: true,
		},
	},
});
