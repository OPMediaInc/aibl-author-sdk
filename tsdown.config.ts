import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: ['src/index.ts', 'src/mcp/index.ts'],
  format: ['esm', 'cjs'],
  platform: 'node',
  target: 'es2022',
  clean: true,
  sourcemap: true,
  treeshake: true,
  copy: ['openapi.json'],
  deps: {
    // Externalize all third-party npm packages (including dev/transitive node_modules types),
    // while inlining private monorepo packages (@aibl-author/*, @shared/*) into JS & DTS outputs.
    neverBundle: true,
    alwaysBundle: [/^@aibl-author\//, /^@shared\//],
  },
  dts: true,
  outExtensions({ format }) {
    return {
      js: format === 'cjs' ? '.cjs' : '.js',
      dts: format === 'cjs' ? '.d.cts' : '.d.ts',
    };
  },
  publint: true,
  attw: { profile: 'node16' },
});
