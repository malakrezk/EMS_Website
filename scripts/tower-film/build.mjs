// Builds the Home hero's chapter film from the generated clips: one short video per chapter transition, forward and reverse, with the
// camera's acceleration and settle baked in at 60 fps; a sharp still of every resting view; the opening fly-in; and the manifest the
// site reads (src/pages/Home/towerFilm.json).
//
//   node scripts/tower-film/build.mjs [path/to/clips] [--only=opening|stills|t0,t3…] [--variants=qhd,hd,sd] [--clean]
//
// Default clips folder: ../EMS_Cinematic_Higgsfield/clips (the production originals, kept outside public/ so they are never deployed;
// this script only reads them). Needs FFmpeg with libx264 and libwebp: on PATH, or set FFMPEG_PATH / FFPROBE_PATH.
//
// How it works. The clips are rendered once, frame by frame, to lossless 2560 × 1440 PNGs in a cache folder (the film's 24 fps
// timeline, joined exactly as before: each clip eased onto the framing of the next and dissolved into it over four frames). Each chapter
// transition is then retimed from those frames: the camera leaves its view gently, gathers pace and settles slowly onto the next, and the
// slow stretches are blended between neighbouring frames so the 24 fps footage plays as even 60 fps motion (a chapter marked `glide` has
// true in-between frames drawn first, by motion interpolation, for a long move that blending left stepping). Every transition is encoded
// on its own, in both directions, so the site plays it natively from its first frame (no seeking, no scrubbing) and the reverse is a
// real video too. The first frame of every transition is the still of the view it leaves and its last frame the still of the view it
// arrives at, so the site can swap between still and video without a visible step.
//
// Writes, replacing any earlier run:
//   public/animations/tower-film/{qhd,hd,sd}/opening.mp4            the fly-in to the tower, arriving decelerating on chapter 0
//   public/animations/tower-film/{qhd,hd,sd}/t{from}-{to}.mp4       a chapter transition (t0-1 … t6-7 forward, t1-0 … t7-6 back)
//   public/animations/tower-film/stills/{qhd,hd}/chapter-{n}.webp   the resting view of each chapter, sharper than the video
//   public/animations/tower-film/opening-poster-{hd,phone}.webp     the fly-in's first frame, painted before the video plays
//   src/pages/Home/towerFilm.json                                   chapters, durations, sizes and a cache version
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { greyFrame, register } from './register.mjs'

const FILM_FPS = 24
const OUTPUT_FPS = 60
const MASTER = { width: 2560, height: 1440 }
/** Frames over which one clip dissolves into the next, and over which a clip eases onto the framing of the one after it. */
const DISSOLVE = 4
const EASE_ONTO = 40

const opening = { id: 'opening', file: 'C01_opening.mp4' }
// In the order the journey is travelled.
const film = [
  { id: 'bms-reveal', file: 'C02_bms_reveal.mp4' },
  { id: 'bms-rooftop', file: 'C03_bms_rooftop.mp4' },
  { id: 'scada', file: 'C04_scada_pump_room.mp4' },
  { id: 'data-center', file: 'C05_scada_to_datacenter.mp4' },
  { id: 'iot', file: 'C06_datacenter_to_iot.mp4' },
  { id: 'ai', file: 'C07_iot_to_ai.mp4' },
  { id: 'ai-to-twin', file: 'C08_ai_to_digital_twin.mp4' },
  { id: 'return', file: 'C09_final_return_to_master.mp4' },
]

/**
 * The cut. Each chapter rests on one frame of the 24 fps film (`rest`), and `seconds` is how long the camera takes to fly into it from
 * the chapter before, in either direction. The chapter ids match towerChapters in src/pages/Home/Home.data.ts.
 */
const chapters = [
  { id: 'intro', rest: 0 },
  // Through the opened facade to the cutaway of the whole building, which is held (`via`: the frame, the seconds to reach it, the
  // seconds it holds, the seconds on from it), then up to the rooftop plant, near the clips' own pace (they run 5 s each): faster, the
  // frames of the climb run into one another. Going back there is no stop: `seconds` is the way back.
  // glide: the frames between the footage's own are made by motion interpolation (see glide below), four to each, so this long move, the
  // one that showed the 24 fps footage stepping, plays as continuous motion.
  { id: 'bms', rest: 236, seconds: 4.2, via: { frame: 119, reach: 3.4, hold: 2, on: 4.6 }, glide: 4 },
  { id: 'scada', rest: 353, seconds: 2.9 },
  { id: 'data-center', rest: 470, seconds: 2.9 },
  { id: 'iot', rest: 587, seconds: 2.9 },
  // Out of the apartment, around the tower to the AI floors on its far side (the IoT-to-AI clip, 241 frames: ten seconds of footage,
  // so the move is given longer than the others), and on into the AI control room.
  { id: 'ai', rest: 898, seconds: 6.4 },
  // Out of the control room (the camera is through the glass at frame 920) to the whole tower as its digital twin.
  { id: 'twin', rest: 1085, seconds: 3.8 },
  { id: 'future', rest: 1203, seconds: 3 },
]
/**
 * The pictures the clips were generated from (EMS_Cinematic_Higgsfield/frames), each at the film frame where two clips meet on it. The
 * clips dissolve into one another there, which leaves a soft double image, so the picture itself takes that frame, and the frames beside
 * it dissolve into and out of it: a chapter that rests there (and its still) shows the original picture, sharp. Each sits exactly on the
 * first frame of the clip that follows it (measured with register.mjs: no zoom, no shift).
 */
const keyframes = [
  { at: 0, file: 'F00_master.png' },
  { at: 119, file: 'F01_bms_cutaway_push.png' },
  { at: 236, file: 'N2_bms_rooftop.png' },
  { at: 353, file: 'N3_scada_pump_room.png' },
  { at: 470, file: 'N4_datacenter_floor.png' },
  { at: 587, file: 'N5_iot_floor_curved.png' },
  { at: 1085, file: 'F07_digital_twin.png' },
]
/** The camera's speed into and out of a held view (`via`): it slows right down onto it and gathers pace again from rest. */
const holdCourse = { reach: { start: .35, end: .04 }, on: { start: .04, end: .1 } }
/**
 * The camera's speed through a transition, as a share of its average: it leaves at `start`, gathers pace smoothly to about 1.7 times
 * the average mid-way and settles at `end`, so it neither lurches off nor brakes hard. The speed is that of the picture itself (how much
 * it changes from frame to frame, measured below), not of the frames: the generated clips each ease in and out of their own views, and a
 * transition can cross two of them, so timing by frames would crawl at the ends and slow down mid-way where two clips meet.
 */
const course = { start: .35, end: .15 }
/** The opening is already flying when it starts and slows right down into its arrival. */
const openingCourse = { start: 1.2, end: .08, seconds: 4.2 }
/**
 * The opening is encoded a little lighter than the transitions (this much higher a CRF): it is fetched as the page opens, it is fast
 * motion almost throughout, and it lands on the sharp still of the tower.
 */
const OPENING_CRF = 3
/** The interval, in seconds of a transition, at which the manifest records the film time it shows (for the text to follow the camera). */
const MAP_STEP = .05

const videoVariants = [
  { name: 'qhd', width: 2560, height: 1440, crf: 23 },
  { name: 'hd', width: 1920, height: 1080, crf: 22 },
  { name: 'sd', width: 1280, height: 720, crf: 24 },
]
const stillVariants = [
  { name: 'qhd', width: 2560, quality: 90 },
  { name: 'hd', width: 1920, quality: 88 },
  // For the chapter list shown when motion is reduced.
  { name: 'sd', width: 1280, quality: 84 },
]

const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg'
const ffprobe = process.env.FFPROBE_PATH || 'ffprobe'
const args = process.argv.slice(2)
const flag = name => args.find(arg => arg.startsWith(`--${name}=`))?.slice(name.length + 3)
const only = flag('only')?.split(',')
const variantFilter = flag('variants')?.split(',')
const clipsRoot = path.resolve(args.find(arg => !arg.startsWith('--')) || '../EMS_Cinematic_Higgsfield/clips')
const keyframesRoot = path.resolve(clipsRoot, '../frames')
const outputRoot = path.resolve('public/animations/tower-film')
const manifestPath = path.resolve('src/pages/Home/towerFilm.json')
const wanted = name => !only || only.includes(name)
const variants = videoVariants.filter(variant => !variantFilter || variantFilter.includes(variant.name))

const run = (command, commandArgs) => execFileSync(command, commandArgs, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1048576 })
const megabytes = bytes => (bytes / 1048576).toFixed(1)
const size = file => fs.statSync(file).size
const pad = index => String(index).padStart(4, '0')

for (const clip of [opening, ...film]) {
  clip.path = path.join(clipsRoot, clip.file)
  if (!fs.existsSync(clip.path)) { console.error(`Clip not found: ${clip.path}`); process.exit(1) }
  clip.frames = Number(run(ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=nb_frames', '-of', 'csv=p=0', clip.path]).trim())
}

// A short hash of the clips (their sizes and first bytes): it names the cache of rendered frames, and with the settings it versions the
// site's URLs so browsers fetch new files when anything changes.
const clipHash = createHash('sha1').update(JSON.stringify({ MASTER, DISSOLVE, EASE_ONTO }))
for (const clip of [opening, ...film]) {
  const handle = fs.openSync(clip.path, 'r')
  const head = Buffer.alloc(Math.min(262144, fs.fstatSync(handle).size))
  fs.readSync(handle, head, 0, head.length, 0)
  fs.closeSync(handle)
  clipHash.update(head).update(String(size(clip.path)))
}
const masterKey = clipHash.digest('hex').slice(0, 10)
const cacheRoot = path.join(os.tmpdir(), 'ems-tower-film')
if (args.includes('--clean')) { fs.rmSync(cacheRoot, { recursive: true, force: true }); console.log(`Removed ${cacheRoot}`); process.exit(0) }
const masterRoot = path.join(cacheRoot, masterKey)

// ---------- 1. The master frames ----------
// Every clip is brought to the same 16:9 frame (the generator's sizes differ by a few pixels) and read as BT.709 (the clips are HD
// video; some are untagged), then written as RGB, so the videos and the stills made from these frames show the same colours.
const { width: W, height: H } = MASTER
const cover = `setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv,` +
  `scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos+accurate_rnd+full_chroma_int,crop=${W}:${H},setsar=1`

/** The filter that eases a clip's last frames onto the framing of the clip that follows it ('' when nothing is needed). */
function easeOnto(clip, next) {
  const [width, height] = [480, 270]
  const fit = register(greyFrame(clip.path, clip.frames - 1, width, height), greyFrame(next.path, 0, width, height), width, height)
  const uncovers = Math.abs(fit.dx) > (fit.scale - 1) / 2 || Math.abs(fit.dy) > (fit.scale - 1) / 2
  if (fit.scale < 1.002 || uncovers) return ''
  const from = clip.frames - 1 - EASE_ONTO
  const t = `clip((n-${from})/${EASE_ONTO},0,1)`
  const e = `(${t}*${t}*(3-2*${t}))`
  const zoom = `(1+${(fit.scale - 1).toFixed(5)}*${e})`
  return `,scale=w='2*trunc(${W}*${zoom}/2)':h='2*trunc(${H}*${zoom}/2)':eval=frame:flags=lanczos,` +
    `crop=${W}:${H}:x='(iw-${W})/2-${(fit.dx * W).toFixed(3)}*${e}':y='(ih-${H})/2-${(fit.dy * H).toFixed(3)}*${e}'`
}

const clipFolder = clip => path.join(masterRoot, clip.id)
const renderClip = (clip, next) => {
  const folder = clipFolder(clip)
  if (fs.existsSync(path.join(folder, 'done'))) return
  fs.rmSync(folder, { recursive: true, force: true })
  fs.mkdirSync(folder, { recursive: true })
  const onto = next ? easeOnto(clip, next) : ''
  console.log(`  ${clip.file}${onto ? ' (eased onto the next clip)' : ''}`)
  run(ffmpeg, ['-v', 'error', '-y', '-i', clip.path, '-vf', `${cover}${onto},scale=in_color_matrix=bt709:in_range=tv,format=rgb24`,
    '-start_number', '0', '-compression_level', '1', path.join(folder, '%04d.png')])
  fs.writeFileSync(path.join(folder, 'done'), '')
}
const blendFolder = path.join(masterRoot, 'dissolves')
/** A frame part way through a dissolve: `from` with `into` laid over it at `share`. */
const blend = (from, into, share, name) => {
  const output = path.join(blendFolder, `${name}.png`)
  if (!fs.existsSync(output)) {
    fs.mkdirSync(blendFolder, { recursive: true })
    run(ffmpeg, ['-v', 'error', '-y', '-i', into, '-i', from, '-filter_complex', `[0:v][1:v]blend=all_mode=normal:all_opacity=${share.toFixed(4)},format=rgb24`,
      '-frames:v', '1', '-compression_level', '1', output])
  }
  return output
}

console.log(`Master frames (${W} × ${H}) in ${masterRoot}`)
renderClip(opening, film[0])
film.forEach((clip, index) => renderClip(clip, film[index + 1]))
const clipFrame = (clip, index) => path.join(clipFolder(clip), `${pad(index)}.png`)

// The film's frames in order: each clip after the first starts inside the dissolve from the one before it, as the old frame sequence did.
const filmFrames = []
/** For a frame inside a dissolve, the two clip frames it is made of. */
const dissolved = new Map()
film.forEach((clip, index) => {
  for (let frame = 0; frame < clip.frames; frame++) {
    const next = film[index + 1]
    const into = next && frame >= clip.frames - DISSOLVE ? frame - (clip.frames - DISSOLVE) : -1
    if (into < 0) { if (index === 0 || frame >= DISSOLVE) filmFrames.push(clipFrame(clip, frame)); continue }
    dissolved.set(filmFrames.length, { from: clipFrame(clip, frame), into: clipFrame(next, into) })
    filmFrames.push(blend(clipFrame(clip, frame), clipFrame(next, into), (into + 1) / (DISSOLVE + 1), `${clip.id}-${into}`))
  }
})
// The original pictures, laid in where the clips meet on them.
const keyFolder = path.join(masterRoot, 'keyframes')
fs.mkdirSync(keyFolder, { recursive: true })
for (const { at, file } of keyframes) {
  const source = path.join(keyframesRoot, file)
  if (!fs.existsSync(source)) { console.error(`Picture not found: ${source}`); process.exit(1) }
  const picture = path.join(keyFolder, `${path.parse(file).name}.png`)
  if (!fs.existsSync(picture)) {
    run(ffmpeg, ['-v', 'error', '-y', '-i', source, '-vf', `scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos+accurate_rnd,crop=${W}:${H},setsar=1,format=rgb24`,
      '-frames:v', '1', '-compression_level', '1', picture])
  }
  const name = `key-${at}`
  // The two frames before it dissolve from the clip that arrives into the picture; the one after, from the picture into the clip that leaves.
  for (const [offset, share] of [[-2, 1 / 3], [-1, 2 / 3]]) {
    if (at + offset < 0) continue
    filmFrames[at + offset] = blend(dissolved.get(at + offset)?.from ?? filmFrames[at + offset], picture, share, `${name}-in${-offset}`)
  }
  const after = dissolved.get(at + 1)
  if (after) filmFrames[at + 1] = blend(picture, after.into, .5, `${name}-out`)
  filmFrames[at] = picture
}
// The fly-in: the opening clip, dissolving at its end into the film's first frame, the tower view chapter 0 rests on.
const openingFrames = []
for (let frame = 0; frame < opening.frames; frame++) {
  const into = frame - (opening.frames - DISSOLVE)
  openingFrames.push(into < 0 ? clipFrame(opening, frame) : blend(clipFrame(opening, frame), filmFrames[0], (into + 1) / (DISSOLVE + 1), `opening-${into}`))
}
openingFrames.push(filmFrames[0])
console.log(`  film: ${filmFrames.length} frames (${(filmFrames.length / FILM_FPS).toFixed(2)} s), opening: ${openingFrames.length}`)
const restOf = chapter => Math.min(filmFrames.length - 1, chapter.rest)

// ---------- 2. How far the picture travels ----------
/**
 * How much the picture changes from each frame of a run to the next (mean difference of small, softened greyscale copies): a measure of
 * how fast the camera appears to move, cached with the master frames.
 */
function measureChanges(frames, name) {
  const cachePath = path.join(masterRoot, `changes-${name}.json`)
  if (fs.existsSync(cachePath)) return JSON.parse(fs.readFileSync(cachePath, 'utf8'))
  const listPath = path.join(cacheRoot, `changes-${name}.ffconcat`)
  fs.writeFileSync(listPath, ['ffconcat version 1.0', ...frames.flatMap(frame => [`file '${frame.replaceAll('\\', '/')}'`, `duration ${(1 / FILM_FPS).toFixed(6)}`])].join('\n'))
  const result = spawnSync(ffmpeg, ['-v', 'error', '-f', 'concat', '-safe', '0', '-i', listPath, '-vf',
    'scale=256:144:flags=area,format=gray,gblur=sigma=1.2,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-',
    '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 64 * 1048576 })
  const changes = [...`${result.stdout}${result.stderr}`.matchAll(/YAVG=([\d.]+)/g)].map(match => Number(match[1])).slice(0, frames.length - 1)
  if (changes.length !== frames.length - 1) throw new Error(`Measured ${changes.length} changes over ${frames.length} frames of ${name}`)
  fs.writeFileSync(cachePath, JSON.stringify(changes))
  return changes
}
/** The changes, smoothed over a few frames so a flicker or a pass through a wall does not jolt the timing, and never quite zero, so the
 * camera never stops mid-way where the picture holds still. */
const steady = changes => {
  const smoothed = changes.map((_, index) => {
    const around = changes.slice(Math.max(0, index - 3), index + 4)
    return around.reduce((sum, value) => sum + value, 0) / around.length
  })
  const mean = smoothed.reduce((sum, value) => sum + value, 0) / smoothed.length
  return smoothed.map(value => Math.max(value, mean * .08))
}
/** How far along a run each of its frames is, 0 to 1, given the change from each frame to the next. */
const positionsOf = changes => {
  const total = changes.reduce((sum, value) => sum + value, 0)
  let covered = 0
  return [0, ...changes.map(value => (covered += value) / total)]
}
console.log('Measuring the camera\'s motion')
const filmChanges = steady(measureChanges(filmFrames, `film-${createHash('sha1').update(JSON.stringify(keyframes)).digest('hex').slice(0, 6)}`))
const openingChanges = steady(measureChanges(openingFrames, 'opening'))

// ---------- 3. The transitions ----------
/** The share of the way covered at a share `u` of a transition's time, for a speed that runs from `start` to `end` (shares of the
 * average) with a smooth rise between them. src/pages/Home/components/towerFilm.ts has the same course. */
const coursePosition = (u, start, end) => {
  const rise = 2 * (1 - (start + end) / 2)
  return start * (u - u * u / 2) + end * u * u / 2 + rise * (u / 2 - Math.sin(2 * Math.PI * u) / (4 * Math.PI))
}
/** The share of the time at which the course has covered `share` of the way. */
const courseTime = (share, start, end) => {
  let low = 0
  let high = 1
  for (let step = 0; step < 50; step++) {
    const middle = (low + high) / 2
    if (coursePosition(middle, start, end) < share) low = middle
    else high = middle
  }
  return (low + high) / 2
}

/**
 * Encodes a run of frames as one video per size, each frame shown from its time in `times` (seconds) until the next one's; the framerate filter then resamples to 60 fps, blending neighbouring frames where the camera moves
 * slower than the footage, so slow stretches glide instead of stepping. The last frame is held for two output frames, so the video ends
 * exactly on it.
 */
const LIST_CLOCK = 'option framerate 6000'
function encode(frames, times, name, crfOffset = 0) {
  const last = frames.length - 1
  const seconds = times[last]
  // Each picture is read on a fine clock (LIST_CLOCK). Left to itself FFmpeg reads a picture on a clock of 1/25 s and rounds every time
  // in the list to it, which made the camera move in 25 steps a second, some frames repeated, however evenly the times were set.
  const list = ['ffconcat version 1.0']
  frames.forEach((frame, index) => {
    list.push(`file '${frame.replaceAll('\\', '/')}'`, LIST_CLOCK)
    list.push(`duration ${(index < last ? times[index + 1] - times[index] : 2 / OUTPUT_FPS).toFixed(6)}`)
  })
  list.push(`file '${frames[last].replaceAll('\\', '/')}'`, LIST_CLOCK)
  const listPath = path.join(cacheRoot, `${name}.ffconcat`)
  fs.writeFileSync(listPath, list.join('\n'))
  const outputs = {}
  for (const variant of variants) {
    const folder = path.join(outputRoot, variant.name)
    fs.mkdirSync(folder, { recursive: true })
    const output = path.join(folder, `${name}.mp4`)
    run(ffmpeg, ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', listPath,
      // Scaled and converted to video colour first, so the blending runs at the output size on the colours the encoder receives.
      '-vf', `scale=${variant.width}:${variant.height}:flags=lanczos+accurate_rnd:out_color_matrix=bt709:out_range=tv,format=yuv420p,framerate=fps=${OUTPUT_FPS}:scene=100`,
      '-c:v', 'libx264', '-preset', 'slow', '-crf', String(variant.crf + crfOffset), '-profile:v', 'high', '-tune', 'film', '-g', String(OUTPUT_FPS), '-bf', '2',
      '-rc-lookahead', '30', '-threads', '8', '-fps_mode', 'cfr', '-r', String(OUTPUT_FPS),
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-an', output])
    const probe = run(ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=nb_frames:format=duration', '-of', 'json', output])
    const { streams, format } = JSON.parse(probe)
    outputs[variant.name] = { bytes: size(output), frames: Number(streams[0].nb_frames), duration: Number(Number(format.duration).toFixed(3)) }
  }
  const summary = Object.entries(outputs).map(([key, value]) => `${key} ${megabytes(value.bytes)} MB`).join(', ')
  console.log(`  ${name}: ${frames.length} frames → ${(seconds + 2 / OUTPUT_FPS).toFixed(2)} s at ${OUTPUT_FPS} fps (${summary})`)
  return outputs
}

/** A run of values with `factor` − 1 evenly spaced ones laid between each pair: the positions, or film frames, of a run's in-between frames. */
const spread = (values, factor) => factor === 1 ? values : values.flatMap((value, index) => index === values.length - 1 ? [value]
  : Array.from({ length: factor }, (_, part) => value + (values[index + 1] - value) * part / factor))
/** When each frame of a run is shown, in seconds: the run takes `seconds`, the picture moving along the course. With in-between frames
 * (`factor` to each of the footage's), theirs too. */
const timesOf = (changes, seconds, { start, end }, factor = 1) => spread(positionsOf(changes), factor).map(position => courseTime(position, start, end) * seconds)
/** The same for a run that stops on one of its frames: it reaches frame `stop` (an index into the run), holds, and goes on. */
const timesVia = (changes, stop, { reach, hold, on }, factor = 1) => [
  ...timesOf(changes.slice(0, stop), reach, holdCourse.reach, factor),
  ...timesOf(changes.slice(stop), on, holdCourse.on, factor).slice(1).map(time => reach + hold + time),
]

/**
 * In-between frames for a run, so that it has `factor` frames to each of the footage's: made by FFmpeg's motion interpolation (each
 * in-between frame is drawn by moving the picture along its measured motion, not by fading one frame into the next), at the masters'
 * size and in full colour. The footage's own frames are kept as they are. The work is cut into short stretches done side by side, and
 * kept in the cache, named for the frames it was made from. Returns the run with its in-between frames in place.
 */
const GLIDE_FILTER = 'mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none'
const GLIDE_STRETCH = 8
async function glide(frames, factor, name) {
  const last = frames.length - 1
  const key = createHash('sha1').update(JSON.stringify([frames.map(frame => path.relative(masterRoot, frame)), factor, GLIDE_FILTER, GLIDE_STRETCH, 'exact rate'])).digest('hex').slice(0, 8)
  const folder = path.join(masterRoot, `glide-${name}-${key}`)
  const stretches = []
  for (let from = 0; from < last; from += GLIDE_STRETCH) stretches.push({ from, to: Math.min(last, from + GLIDE_STRETCH), folder: path.join(folder, pad(from)) })
  const todo = stretches.filter(stretch => !fs.existsSync(path.join(stretch.folder, 'done')))
  if (todo.length) console.log(`  ${name}: drawing ${last * (factor - 1)} in-between frames (${todo.length} stretches)`)
  const work = async () => {
    for (let stretch = todo.shift(); stretch; stretch = todo.shift()) {
      fs.rmSync(stretch.folder, { recursive: true, force: true })
      fs.mkdirSync(stretch.folder, { recursive: true })
      // Two frames past the stretch (the run's next, or its last again), so its final in-between frames have something to move towards.
      const input = [...frames.slice(stretch.from, stretch.to + 1), frames[Math.min(last, stretch.to + 1)], frames[Math.min(last, stretch.to + 2)]]
      const listPath = path.join(stretch.folder, 'frames.ffconcat')
      // Read at the film's own rate, exactly (see LIST_CLOCK), so the in-between frames fall at even parts of the way between its frames.
      const entry = frame => [`file '${frame.replaceAll('\\', '/')}'`, `option framerate ${FILM_FPS}`]
      fs.writeFileSync(listPath, ['ffconcat version 1.0', ...input.flatMap(frame => [...entry(frame), `duration ${(1 / FILM_FPS).toFixed(6)}`]), ...entry(input[input.length - 1])].join('\n'))
      const count = (stretch.to - stretch.from) * factor + 1
      await new Promise((resolve, reject) => {
        const child = spawn(ffmpeg, ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-vf',
          `scale=out_color_matrix=bt709:out_range=pc,format=yuv444p,minterpolate=fps=${FILM_FPS * factor}:${GLIDE_FILTER},scale=in_color_matrix=bt709:in_range=pc,format=rgb24`,
          '-frames:v', String(count), '-start_number', '0', '-compression_level', '1', path.join(stretch.folder, '%04d.png')], { stdio: ['ignore', 'ignore', 'pipe'] })
        let errors = ''
        child.stderr.on('data', chunk => { errors += chunk })
        child.on('error', reject)
        child.on('close', code => code === 0 ? resolve() : reject(new Error(`FFmpeg failed on ${name} ${stretch.from}: ${errors}`)))
      })
      if (!fs.existsSync(path.join(stretch.folder, `${pad(count - 1)}.png`))) throw new Error(`${name} ${stretch.from}: fewer than ${count} frames drawn`)
      fs.writeFileSync(path.join(stretch.folder, 'done'), '')
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, Math.min(6, os.cpus().length - 2)) }, work))
  return frames.flatMap((frame, index) => {
    if (index === last) return [frame]
    const stretch = stretches[Math.floor(index / GLIDE_STRETCH)]
    return [frame, ...Array.from({ length: factor - 1 }, (_, part) => path.join(stretch.folder, `${pad((index - stretch.from) * factor + part + 1)}.png`))]
  })
}
/** The film time (seconds) a transition shows every MAP_STEP seconds of its own time, for a run of film frames and their times. */
function filmMap(indices, times) {
  const map = []
  const seconds = times[times.length - 1]
  const steps = Math.ceil(seconds / MAP_STEP - 1e-9)
  let at = 0
  for (let step = 0; step <= steps; step++) {
    const time = Math.min(seconds, step * MAP_STEP)
    while (at < times.length - 2 && times[at + 1] < time) at++
    const span = times[at + 1] - times[at]
    const part = span > 0 ? Math.min(1, Math.max(0, (time - times[at]) / span)) : 0
    map.push(Number(((indices[at] + (indices[at + 1] - indices[at]) * part) / FILM_FPS).toFixed(3)))
  }
  return map
}

const previous = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {}
const transitions = previous.transitions ? [...previous.transitions] : []
let openingManifest = previous.opening
const sizesOf = (outputs, earlier = {}) => ({ ...earlier, ...Object.fromEntries(Object.entries(outputs).map(([key, value]) => [key, value.bytes])) })

if (wanted('opening')) {
  console.log('Opening fly-in')
  const outputs = encode(openingFrames, timesOf(openingChanges, openingCourse.seconds, openingCourse), 'opening', OPENING_CRF)
  openingManifest = { seconds: openingCourse.seconds, duration: Object.values(outputs)[0].duration, sizes: sizesOf(outputs, previous.opening?.sizes) }
  for (const [name, width] of [['opening-poster-hd.webp', 1920], ['opening-poster-phone.webp', 960]]) {
    run(ffmpeg, ['-v', 'error', '-y', '-i', openingFrames[0], '-vf', `scale=${width}:-2:flags=lanczos`, '-c:v', 'libwebp', '-quality', '86', '-preset', 'photo', '-compression_level', '6', path.join(outputRoot, name)])
  }
}

console.log('Transitions')
for (let index = 0; index < chapters.length - 1; index++) {
  if (!wanted(`t${index}`)) continue
  const [from, to] = [restOf(chapters[index]), restOf(chapters[index + 1])]
  const indices = Array.from({ length: to - from + 1 }, (_, step) => from + step)
  const changes = filmChanges.slice(from, to)
  const { seconds: secondsBack, via, glide: factor = 1 } = chapters[index + 1]
  const ahead = via ? timesVia(changes, via.frame - from, via, factor) : timesOf(changes, secondsBack, course, factor)
  const back = timesOf([...changes].reverse(), secondsBack, course, factor)
  const seconds = Number(ahead[ahead.length - 1].toFixed(3))
  const run = indices.map(frame => filmFrames[frame])
  const shown = factor > 1 ? await glide(run, factor, `t${index}`) : run
  const forwardOutputs = encode(shown, ahead, `t${index}-${index + 1}`)
  const backOutputs = encode([...shown].reverse(), back, `t${index + 1}-${index}`)
  const earlier = previous.transitions?.[index]?.sizes
  transitions[index] = {
    from: index, to: index + 1, seconds, secondsBack, duration: Object.values(forwardOutputs)[0].duration,
    forward: filmMap(spread(indices, factor), ahead), back: filmMap([...spread(indices, factor)].reverse(), back),
    sizes: { forward: sizesOf(forwardOutputs, earlier?.forward), back: sizesOf(backOutputs, earlier?.back) },
  }
}

// ---------- 4. The stills ----------
const stills = { ...previous.stills }
if (wanted('stills')) {
  console.log('Stills')
  for (const variant of stillVariants) {
    const folder = path.join(outputRoot, 'stills', variant.name)
    fs.mkdirSync(folder, { recursive: true })
    const bytes = chapters.map((chapter, index) => {
      const output = path.join(folder, `chapter-${index}.webp`)
      run(ffmpeg, ['-v', 'error', '-y', '-i', filmFrames[restOf(chapter)], '-vf', `scale=${variant.width}:-2:flags=lanczos+accurate_rnd`,
        '-c:v', 'libwebp', '-quality', String(variant.quality), '-preset', 'photo', '-compression_level', '6', output])
      return size(output)
    })
    // The opening view, small and blurred: what stands around the picture where it keeps back from the edges of a wide screen.
    run(ffmpeg, ['-v', 'error', '-y', '-i', filmFrames[restOf(chapters[0])], '-vf', 'scale=480:-2:flags=area,gblur=sigma=9',
      '-c:v', 'libwebp', '-quality', '70', path.join(outputRoot, 'opening-surround.webp')])
    stills[variant.name] = { width: variant.width, height: Math.round(variant.width * H / W), sizes: bytes }
    console.log(`  ${variant.name}: ${chapters.length} stills, ${megabytes(bytes.reduce((sum, value) => sum + value, 0))} MB`)
  }
}

const version = createHash('sha1').update(masterKey).update(JSON.stringify({ chapters, keyframes, holdCourse, course, openingCourse, OPENING_CRF, videoVariants, stillVariants, OUTPUT_FPS })).digest('hex').slice(0, 10)
const manifest = {
  version,
  base: '/animations/tower-film',
  fps: OUTPUT_FPS,
  filmFps: FILM_FPS,
  aspect: Number((W / H).toFixed(5)),
  mapStep: MAP_STEP,
  video: Object.fromEntries(videoVariants.map(({ name, width, height }) => [name, { width, height }])),
  stills,
  opening: openingManifest,
  chapters: chapters.map(chapter => ({ id: chapter.id, rest: Number((restOf(chapter) / FILM_FPS).toFixed(3)) })),
  transitions,
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n')
console.log(`Wrote ${path.relative(process.cwd(), manifestPath)} (version ${version})`)
