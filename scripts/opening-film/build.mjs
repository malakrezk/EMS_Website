// Cuts the Home page's opening film (components/OpeningFilmHero) from its source, from "Welcome to Park Lane Smart
// Compound" on: the picture in H.264, the sound as it is in the source (copied, not encoded again).
//
//   node scripts/opening-film/build.mjs            all of it
//   node scripts/opening-film/build.mjs hd-1 sd-1   only these files (and the posters)
//
// The source (404 MB, 1080p, 29.61 fps, 5 min 13 s) is left as it is and stays out of git. GitHub takes no file over 100 MB, so the film is
// split in two at one of its own hard cuts (PART_CUT), which falls in a pause of 0.7 s in the narration: the change from one player to the
// next shows between two shots and is not heard. Each part comes
// in 1080p and, for phones and slow connections, 720p. Raise `version` in src/pages/Home/openingFilm.json by hand when the film changes:
// /animations is served to be cached for good (vercel.json).
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const source = 'public/Park Lane El Attal - Final Video.. (1).mp4'
const only = process.argv.slice(2)
const out = 'public/animations/opening-film'
/** The first frame of the shot that opens part 2, in seconds. */
const PART_CUT = 187.645323
const FRAME = .033772
/**
 * Where the film begins, in seconds: in the pause before "Welcome", whose first sound is at 21.63 s (the sentence before ends at 20.9 s).
 */
const START = 21.5
const PARTS = [['-ss', String(START), '-to', String(PART_CUT - FRAME / 2)], ['-ss', String(PART_CUT - FRAME / 2)]]
const VARIANTS = {
  hd: { scale: null, rate: '4500k', max: '7000k', buffer: '14000k' },
  sd: { scale: 'scale=1280:720:flags=lanczos', rate: '1900k', max: '3200k', buffer: '6400k' },
}
const ffmpeg = args => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' })
const colour = ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv']

mkdirSync(out, { recursive: true })
for (const [name, { scale, rate, max, buffer }] of Object.entries(VARIANTS)) {
  PARTS.forEach((range, index) => {
    if (only.length && !only.includes(`${name}-${index + 1}`)) return
    const file = `${out}/${name}-${index + 1}.mp4`
    const log = join(tmpdir(), `opening-film-${name}-${index + 1}`)
    const video = [
      '-i', source, ...range, '-map', '0:v:0', '-sn', '-map_metadata', '-1', ...(scale ? ['-vf', scale] : []),
      '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p', ...colour,
      '-b:v', rate, '-maxrate', max, '-bufsize', buffer, '-g', '60', '-passlogfile', log,
    ]
    ffmpeg([...video, '-pass', '1', '-f', 'null', '-'])
    ffmpeg([...video, '-pass', '2', '-map', '0:a:0', '-c:a', 'copy', '-movflags', '+faststart', file])
    for (const end of ['-0.log', '-0.log.mbtree']) rmSync(log + end, { force: true })
    console.log(file, (statSync(file).size / 1e6).toFixed(1), 'MB')
  })
}
// The film's first frame, painted until it plays.
ffmpeg(['-i', `${out}/hd-1.mp4`, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '72', `${out}/poster.webp`])
ffmpeg(['-i', `${out}/hd-1.mp4`, '-frames:v', '1', '-vf', 'scale=1280:-2:flags=lanczos', '-c:v', 'libwebp', '-quality', '72', `${out}/poster-phone.webp`])
