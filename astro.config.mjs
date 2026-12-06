import {defineConfig} from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import {unified} from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import optimizeCss from './integrations/optimize-css.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const gamsGrammar = JSON.parse(
    fs.readFileSync(
        new URL('./src/syntaxes/gams.tmLanguage.json', import.meta.url),
        'utf-8',
    ),
);

const siteUrl = 'https://optexpert.org';

// نگاشت خودکار «مسیر صفحه → تاریخ آخرین انتشار» برای sitemap. این تاریخ‌ها
// مستقیم از pubDate هر فایل md خوانده می‌شوند — با هر تغییر یا انتشار مطلب
// جدید، sitemap خودش لحظه‌ی build بعدی به‌روز می‌شود، بدون هیچ کار دستی.
const CONTENT_ROUTES = {
    notes: 'notes',
    'notes-en': 'en/notes',
    projects: 'projects',
    courses: 'courses',
    books: 'books',
    softwares: 'softwares'
};
const lastmodByPath = new Map();
for (const [collection, routeSegment] of Object.entries(CONTENT_ROUTES)) {
    const dir = fileURLToPath(new URL(`./src/content/${collection}/`, import.meta.url));
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
        if (!entry.isDirectory()) continue;
        // Match the .md file case-insensitively (e.g. folder cp-debug, file CP-debug.md).
        const folder = path.join(dir, entry.name);
        const mdName = fs.readdirSync(folder).find((f) => f.toLowerCase() === `${entry.name.toLowerCase()}.md`);
        if (!mdName) continue;
        const content = fs.readFileSync(path.join(folder, mdName), 'utf-8');
        // lastmod = the newer of pubDate and updatedDate.
        const dates = ['pubDate', 'updatedDate']
            .map((key) => content.match(new RegExp(`^${key}:\\s*"?(\\d{4}-\\d{2}-\\d{2})"?`, 'm')))
            .filter(Boolean)
            .map((m) => new Date(m[1]));
        if (dates.length) lastmodByPath.set(`/${routeSegment}/${entry.name.toLowerCase()}/`, new Date(Math.max(...dates)));
    }
}

const redirects = {
        '/services/optimization-project': '/consultation/',
        '/posts/2026/06/20/Advanced-Power-System-Course': '/courses/advanced-power-system/',
        '/posts/2026/06/24/vrp-python-course': '/courses/vrp-python/',
        '/projects/load_hosting': '/projects/load-hosting/',
        '/notes/cp_intro': '/notes/cp-intro/',
        '/notes/acstudies': '/notes/ac-studies/',
        // Health tag variants were merged into one canonical tag.
        '/tags/بهینهسازی-سلامت': '/tags/بهینهسازی-در-حوزه-سلامت/',
        '/posts/2026/06/21/optimization-modeling-course': '/courses/optimization-modeling/',
        '/posts/2026/06/22/intro-power-system-course': '/courses/intro-power-system/',
        '/posts/2026/06/23/uncertainty-modeling-course': '/courses/uncertainty-modeling/',
        '/blog': '/notes/',
};
const redirectPaths = new Set(Object.keys(redirects).map(p => decodeURI(p).replace(/\/$/, '')));

export default defineConfig({
    site: siteUrl,
    output: 'static',
    trailingSlash: 'always',
    compressHTML: true,

    // Responsive srcset for images inside markdown content (components set their own sizes).
    image: {
        layout: 'constrained',
        responsiveStyles: false,
        breakpoints: [480, 640, 800, 1080, 1280, 1600],
    },
    integrations: [
        sitemap({
            filter: (page) => {
                const url = new URL(page);
                const pathname = decodeURI(url.pathname).replace(/\/$/, '');
                return pathname !== '/admin' && !pathname.startsWith('/admin/') && !['/search', '/404', '/404.html'].includes(pathname) && !redirectPaths.has(pathname);
            },
            serialize: (item) => {
                const url = new URL(item.url);
                const lastmod = lastmodByPath.get(url.pathname);
                return lastmod ? {...item, lastmod: lastmod.toISOString()} : item;
            },
        }),
        optimizeCss(),
    ],

    redirects,

    vite: {
        plugins: [tailwindcss()],
    },

    markdown: {
        syntaxHighlight: 'shiki',
        processor: unified({
            remarkPlugins: [remarkMath],
            rehypePlugins: [rehypeKatex],
        }),
        shikiConfig: {
            theme: 'github-dark',
            langs: [gamsGrammar],
        },
    },
});
