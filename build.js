import { build } from 'esbuild'
import { readFileSync as read, writeFileSync as write, mkdirSync } from 'node:fs'
const dev = process.argv.includes('--dev')
const bundle = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'iife',
  minify: !dev,
  write: false,
  define: { DEV: String(dev) },
  loader: { '.png': 'dataurl' },
  target: 'es2022',
})
const font = (p) => 'data:font/woff2;base64,' + read('node_modules/' + p + '.woff2').toString('base64')
const css = read('src/style.css', 'utf8')
  .replace('INTER_FONT', font('@fontsource-variable/inter/files/inter-latin-wght-normal'))
  .replace('DISPLAY_FONT', font('@fontsource/russo-one/files/russo-one-latin-400-normal'))
mkdirSync('dist', { recursive: true })
const html = read('src/index.html', 'utf8')
  .replace('/*STYLE*/', () => css)
  .replace('/*CODE*/', () => bundle.outputFiles[0].text.replaceAll('</script', '<\\/script'))
write(dev ? 'dev.html' : 'dist/index.html', html)
