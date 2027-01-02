// Bygger spelet till en enda fil: node tools/hojdhopp/bygg.mjs
// Använder Vite från frontend/, så kör npm ci där först.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const path = (name) => fileURLToPath(new URL(name, import.meta.url))
const vite = createRequire(path('../../frontend/package.json')).resolve('vite')
const { build } = await import(pathToFileURL(vite).href)

const font = readFileSync(path('font/jersey-15-latin-400-normal.woff2')).toString('base64')
const [{ output }] = [await build({
  root: path('.'),
  configFile: false,
  logLevel: 'warn',
  publicDir: false,
  define: { FONT: JSON.stringify(font) },
  build: { write: false, target: 'es2022', lib: { entry: path('src/game.js'), formats: ['es'], fileName: 'hojdhopp' } },
})].flat()
const code = output[0].code.replaceAll('</script', '<\\/script')
// Ett vanligt skript, så att spelet startar var det än laddas in.
const page = readFileSync(path('src/mall.txt'), 'utf8').replace('%JS%', () => `(async()=>{${code}})().catch(visaFel)`)
mkdirSync(path('../../frontend/public/spel'), { recursive: true })
writeFileSync(path('../../frontend/public/spel/hojdhopp.html'), page)
console.log(`frontend/public/spel/hojdhopp.html, ${Math.round(page.length / 1024)} kB`)
