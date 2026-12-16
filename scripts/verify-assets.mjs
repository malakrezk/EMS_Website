import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const source = fs.readFileSync('src/constants/images.ts', 'utf8')
const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText
const { images } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))
const missing = Object.values(images).filter(url => !fs.existsSync(path.join('public', decodeURIComponent(url))))
console.log(`Checked ${Object.keys(images).length} registered local media assets.`)
if (missing.length) {
  console.error('Missing assets:', missing)
  process.exitCode = 1
} else console.log('All registered local assets exist.')

// The Home hero's film (src/pages/Home/towerFilm.json, written by scripts/tower-film/build.mjs): every file the site can ask for.
const film = JSON.parse(fs.readFileSync('src/pages/Home/towerFilm.json', 'utf8'))
const moves = film.transitions.flatMap(({ from, to }) => [`t${from}-${to}.mp4`, `t${to}-${from}.mp4`])
const filmFiles = [
  ...Object.keys(film.video).flatMap(variant => ['opening.mp4', ...moves].map(name => `${variant}/${name}`)),
  ...Object.keys(film.stills).flatMap(variant => film.chapters.map((_, index) => `stills/${variant}/chapter-${index}.webp`)),
  'opening-poster-hd.webp', 'opening-poster-phone.webp',
]
const filmMissing = filmFiles.filter(name => !fs.existsSync(path.join('public', film.base, name)))
console.log(`Checked ${filmFiles.length} files of the Home hero's film.`)
if (filmMissing.length) {
  console.error('Missing film files:', filmMissing)
  process.exitCode = 1
}

for (const font of ['@fontsource/cormorant-garamond/600.css', '@fontsource/space-grotesk/500.css']) {
  if (!fs.existsSync(path.join('node_modules', font))) { console.error('Missing local font:', font); process.exitCode = 1 }
}
