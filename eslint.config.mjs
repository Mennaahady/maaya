import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

// out/ is the static export, and android/ and ios/ hold the generated store projects and the web copy inside them.
export default defineConfig([...nextVitals, ...nextTs, globalIgnores(['out/**', 'android/**', 'ios/**', 'resources/**'])]);
