import { satteri } from '@astrojs/markdown-satteri';
import { defineConfig } from 'astro/config';
import { capPhotoWidth } from './src/lib/photos.ts';

export default defineConfig({
  site: 'https://t1ffnyw.github.io',
  markdown: { processor: satteri({ hastPlugins: [capPhotoWidth] }) },
});
