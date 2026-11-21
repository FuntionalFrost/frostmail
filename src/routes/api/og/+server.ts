// src/routes/api/og/+server.ts
import { createOgImageHandler } from 'yaxa-svelte/seo';
import { siteConfig } from '#lib/config/site.js';

export const prerender = false;

export const GET = createOgImageHandler({ config: siteConfig });
