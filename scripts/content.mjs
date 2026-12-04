// Loads the site's content modules (src/content/*.ts) in Node through Vite, so the build scripts
// read the same text the pages show: aliases, JSON imports and TypeScript all resolve as in the app.
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

export async function loadContent(siteUrl) {
  // src/lib/paths.ts reads the page's <meta name="app-root"> to build asset URLs. Outside a browser,
  // give it the site root, so image paths come out as /images/….
  globalThis.window ??= { location: { href: siteUrl } }
  globalThis.document ??= { querySelector: () => null }

  const vite = await createServer({ root, configFile: join(root, 'vite.config.ts'), logLevel: 'error', server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  try {
    const [{ ar }, { en }, { site }, { events }, { reviews }] = await Promise.all(
      ['ar', 'en', 'site', 'events', 'reviews'].map((name) => vite.ssrLoadModule(`/src/content/${name}.ts`)),
    )
    return { ar, en, site, events, reviews }
  } finally {
    await vite.close()
  }
}
