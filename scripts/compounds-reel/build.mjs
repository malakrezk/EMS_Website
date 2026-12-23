// Cuts the Home page's Residential Compounds card video (CaseStudiesSection) and its cover from the Park Lane film, the source of the
// opening film too (scripts/opening-film):
//
//   node scripts/compounds-reel/build.mjs
//
// The card plays its video muted and looped, as a preview, so it gets a short reel of the film's compound shots, without the sound: the
// compound's entrance and its parking, the walkway among the homes at dusk, the plaza's fountains, the lawns, the promenade, the commercial
// building and the compound from the air, each running into the next. Its cover is the reel's first frame, so pressing play carries on
// from the picture on screen. Every other shot starts after the film's own dissolve into it. The source (404 MB) is left as it is and
// stays out of git.
import { execFileSync } from 'node:child_process'
import { statSync } from 'node:fs'

const source = 'public/Park Lane El Attal - Final Video.. (1).mp4'
const video = 'public/park-lane-compounds-reel.mp4'
const cover = 'public/park-lane-compounds-poster.webp'
/** The cover: the compound's entrance under its sign, a car guided to its parking (the frame at 93.88 s), whole, at the film's own size. */
const COVER_AT = 93.87
/** The shots, in the film's seconds: where each starts and ends. */
const SHOTS = [
  [COVER_AT, 99.5], // the compound's entrance, from the cover on, its parking guided
  [69.5, 74], // the walkway among the homes at dusk, its sensors coming up
  [142, 146.8], // the plaza's fountains, and the water sensor
  [135.45, 139.6], // the lawn, its watering lit
  [227.5, 230.8], // the promenade, its shops' heat map coming up
  [235, 238.6], // the commercial building over its fountains
  [295.5, 299.8], // the compound from the air, its systems joined up
]
/** How long each shot takes to run into the next, in seconds. */
const BLEND = .6

const ffmpeg = args => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' })
const colour = ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv']

const pieces = SHOTS.map(([start, end], index) => `[s${index}]trim=start=${start}:end=${end},setpts=PTS-STARTPTS[p${index}]`)
let joined = 'p0'
let length = SHOTS[0][1] - SHOTS[0][0]
const blends = SHOTS.slice(1).map(([start, end], index) => {
  const into = `j${index + 1}`
  const step = `[${joined}][p${index + 1}]xfade=transition=fade:duration=${BLEND}:offset=${(length - BLEND).toFixed(3)}[${into}]`
  joined = into
  length += end - start - BLEND
  return step
})
const graph = [
  `[0:v]scale=960:540:flags=lanczos,split=${SHOTS.length}${SHOTS.map((_, index) => `[s${index}]`).join('')}`,
  ...pieces,
  ...blends,
].join(';')

ffmpeg([
  '-i', source, '-filter_complex', graph, '-map', `[${joined}]`, '-an', '-sn', '-map_metadata', '-1',
  '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p', ...colour,
  '-crf', '24', '-maxrate', '2400k', '-bufsize', '4800k', '-g', '60', '-movflags', '+faststart', video,
])
ffmpeg(['-ss', String(COVER_AT), '-i', source, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '90', '-compression_level', '6', cover])
for (const file of [video, cover]) console.log(file, (statSync(file).size / 1e6).toFixed(2), 'MB')
console.log('reel', length.toFixed(2), 's')
