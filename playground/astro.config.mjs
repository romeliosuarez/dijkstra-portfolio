import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';

export default defineConfig({
    markdown: { syntaxHighlight: false },
    security: {
        csp: {
            directives: ["default-src 'self'", "img-src 'self' data:", "object-src 'none'", "base-uri 'self'"],
            scriptDirective: { resources: ["'self'", "'wasm-unsafe-eval'"] }
        }
    },
    vite: {
        resolve: { alias: { '@lucide/astro': fileURLToPath(new URL('./node_modules/@lucide/astro', import.meta.url)) } },
        server: { fs: { allow: ['..'] } }
    }
});
