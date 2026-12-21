interface ImportMetaEnv {
	/** The oxigram release the site documents, e.g. v0.4.0 (set in astro.config.ts). */
	readonly OXIGRAM_VERSION: string;
	/** Where the TL schema behind oxigram.raw is read from (set in astro.config.ts). */
	readonly OXIGRAM_TL: { dir: string } | { url: string };
}
