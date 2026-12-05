import { mergeConfig, defineProject } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineProject({
    test: { name: 'web', environment: 'jsdom', setupFiles: ['./src/test/setup.ts'], css: false },
  }),
);
