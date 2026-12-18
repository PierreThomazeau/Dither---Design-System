import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';

const eslintConfig = defineConfig([
  ...nextVitals,
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    '.source/**',
    // Vendored from liquid-glass (MIT), kept verbatim.
    'registry/dither/lib/liquid-glass/**',
  ]),
]);

export default eslintConfig;
