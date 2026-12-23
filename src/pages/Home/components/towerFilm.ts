import manifest from '../towerFilm.json'

/**
 * The Home hero's chapter film: plays the camera from one resting view of the tower to the next.
 *
 * The film is cut by scripts/tower-film/build.mjs into one short video per move between two neighbouring chapters (each way, so going back
 * is a real video too), with the camera's acceleration and settle baked in at 60 frames a second, and a sharp still of every resting view.
 * Each move plays natively from its first frame: no seeking, no drawing frames by script. Every move starts on the still of the view it
 * leaves and ends on the still of the one it arrives at, so the stills and videos swap without a visible step.
 *
 * States: loading (the opening is on its way, its first frame painted as a poster) → ready (it can play) → transitioning (the opening, a
 * move between chapters, or a cross-fade between two stills for a jump across several) → settled (resting on a chapter's still, waiting
 * for the next gesture). Gestures made while the film moves are dropped; a chapter picked from the list meanwhile is gone to when it settles.
 *
 * Media, all inside the host element and layered there:
 *   two stills (double-buffered: the view on screen and the next, decoded before it is needed),
 *   three videos (the move playing and the two that can follow it, forward and back, each fetched whole and loaded before it is played).
 * A move is played only once its video is entirely in memory and its first frame decoded, so it never waits mid-way, and the view on
 * screen is never taken away before the next one is ready.
 *
 * Fetching, so the film plays on an ordinary connection too: each video comes in the largest size that can be there by the time it is
 * wanted, going by the speed the film's own downloads have had (`line`), so a slower connection gets a lighter video rather than none. The
 * next move is fetched while the camera is still flying, then the one after it, one at a time; a download no longer wanted is broken off,
 * so it never holds up the one that is.
 */

export const towerFilm = manifest
export type FilmVideo = keyof typeof manifest.video
export type FilmStill = keyof typeof manifest.stills
export const LAST_CHAPTER = manifest.chapters.length - 1

const OPENING = 'opening'
/** The film's sizes, lightest first. */
const VARIANTS: FilmVideo[] = ['sd', 'hd', 'qhd']

const asset = (path: string) => `${manifest.base}/${path}?v=${manifest.version}`
export const filmStillUrl = (variant: FilmStill, chapter: number) => asset(`stills/${variant}/chapter-${chapter}.webp`)
/** A video by what it holds: 'opening', or 'from-to' for a move. */
const clipUrl = (variant: FilmVideo, key: string) => asset(`${variant}/${key === OPENING ? key : `t${key}`}.mp4`)
/** Its size in bytes, in each of the film's sizes. */
const clipSizes = (key: string): Record<FilmVideo, number> => {
  if (key === OPENING) return manifest.opening.sizes
  const [from, to] = key.split('-').map(Number)
  return manifest.transitions[Math.min(from, to)].sizes[to > from ? 'forward' : 'back']
}
/** The flight in's first frame, painted until its video plays: 1920 px wide, or 960 for phones. Versioned like the rest of the film, as
 * /animations is served to be cached for good (vercel.json). */
/** The opening view, small and blurred, for around the picture where it stands back from a wide screen's edges. */
export const filmSurroundUrl = () => asset('opening-surround.webp')
export const filmPosterUrl = (phone: boolean) => asset(phone ? 'opening-poster-phone.webp' : 'opening-poster-hd.webp')

/** How long a move waits for its video before crossing to the next view through the stills instead, in ms (a very slow connection). */
const FALLBACK_WAIT = 9000
/** How long the opening may take to be ready before the page settles on the tower without it, in ms. */
const OPENING_PATIENCE = 7000
/**
 * How long a video may take to arrive, in seconds, when its size is chosen: the opening, waited for, or fetched ahead while the visitor is
 * still on the page's first section; a move fetched while the visitor reads
 * the view before it; one asked for this moment. A move fetched during a flight has the flight's own length and READING_MARGIN.
 */
const BUDGET = { opening: 2, ahead: 8, reading: 4, now: 1.5 }
const READING_MARGIN = 1.5
/** The part of the measured speed counted on, as it varies. */
const SPEED_MARGIN = .8
/** A move being waited for changes to the lightest size if what is left of it would take longer than this, in seconds. */
const HASTEN_AFTER = 1.5
/** The cross-fade between two stills, for a jump across several chapters, in seconds. */
const CUT_SECONDS = .7
/**
 * BMS, the first service. Its flight from the opening view passes by the cutaway of the whole building before the camera climbs to the
 * rooftop plant, so its button always goes that way: from the opening view, or back there first from anywhere else.
 */
const BMS = 1
/**
 * How long a flight rests on a view on its way, in seconds. The BMS flight's video stands still on the cutaway for two seconds; it is
 * played there for only this long, a beat, and goes on from where the camera sets off again.
 */
const STOP_SECONDS = .3
/** Below this part of the film's own pace, forwards or back, the camera counts as standing still. */
const STILL_PACE = .04
/** How long a video takes to give way to the sharper still of its last frame, in ms. */
const SETTLE_FADE = 260
/** How much faster the opening plays when a gesture asks to move on while it is still flying in. */
const OPENING_HURRY = 2.2
/** Videos fetched whole, kept for going back and forth: about two neighbourhoods' worth. */
const KEEP_CLIPS = 6

/**
 * The largest sizes to play and rest on, chosen once for the screen (a video may come lighter, for the connection): enough pixels for the
 * picture as large as it is shown. The views the camera
 * rests on, which are looked at, are as sharp as the screen can show (the 1440p stills from about 2100 device pixels across). The 1440p
 * videos, half as heavy again as the 1080p ones, are kept for large screens, where the picture is shown 1800 px wide or more; on a
 * laptop's dense screen the 1080p video in motion is not told apart from it. Tablets play the 1080p videos at most and phones the 720p ones,
 * which their decoders and connections keep up with at 60 frames a second; a request to save data gets the smallest.
 */
export function pickFilmQuality(mediaWidth: number): { video: FilmVideo; still: FilmStill } {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  const pixels = mediaWidth * Math.min(window.devicePixelRatio || 1, 3)
  const handheld = window.matchMedia('(pointer: coarse)').matches
  const still: FilmStill = pixels > 2100 ? 'qhd' : 'hd'
  if (connection?.saveData) return { video: 'sd', still: 'hd' }
  if (handheld && Math.min(window.innerWidth, window.innerHeight) < 600) return { video: 'sd', still }
  const large = pixels > 2300 && mediaWidth >= 1800 && !handheld
  return { video: large ? 'qhd' : pixels > 1150 ? 'hd' : 'sd', still }
}

export type FilmState = 'loading' | 'ready' | 'transitioning' | 'settled'
export interface FilmMove {
  kind: 'opening' | 'flight' | 'cut'
  /** The chapter it leaves (-1 for the opening) and the one it goes to. */
  from: number
  to: number
  /** How long the camera takes, in seconds at normal speed. */
  seconds: number
}
export interface FilmHandlers {
  state: (state: FilmState, chapter: number, move: FilmMove | null) => void
  /**
   * A frame of a move is on screen: the film time it shows (in seconds of the 24 fps film the chapters are timed against; for the
   * opening, before the film, always 0) and the seconds left until the camera settles.
   */
  frame: (filmTime: number, remaining: number, move: FilmMove) => void
}

/** The film time a move between chapters shows `elapsed` seconds in, from the manifest's map of it. */
const filmTimeAt = (map: readonly number[], elapsed: number) => {
  const at = Math.max(0, elapsed / manifest.mapStep)
  const index = Math.min(map.length - 1, Math.floor(at))
  const next = Math.min(map.length - 1, index + 1)
  return map[index] + (map[next] - map[index]) * Math.min(1, at - index)
}
/** A stretch of a flight's video passed over, from `at` to `to`, in seconds of the video. */
interface FilmSkip { at: number; to: number }
/**
 * Where a flight stands still on its way (the BMS flight, on the cutaway), from its map: the longest stretch on which the film all but
 * stops. All of it but its first STOP_SECONDS is passed over; null if the camera never stands still for longer.
 */
const stopOf = (map: readonly number[]): FilmSkip | null => {
  let longest = { from: 0, to: 0 }
  let from = 0
  for (let index = 1; index <= map.length; index++) {
    if (index < map.length && Math.abs(map[index] - map[index - 1]) < manifest.mapStep * STILL_PACE) continue
    if (index - 1 - from > longest.to - longest.from) longest = { from, to: index - 1 }
    from = index
  }
  const at = longest.from * manifest.mapStep + STOP_SECONDS
  const to = longest.to * manifest.mapStep
  return to > at ? { at, to } : null
}
/** Whether videos report each frame they present (all current browsers; older ones are followed frame by frame of the page instead). */
const frameCallbacks = 'requestVideoFrameCallback' in HTMLVideoElement.prototype
/**
 * Resolves once the page has had a few smooth frames in a row (its own start-up work done: building the page below, laying it out,
 * fonts), or after `limit` ms anyway. The opening starts then, so its first frames are not skipped behind that work.
 */
const calm = (limit: number) => new Promise<void>(resolve => {
  const until = performance.now() + limit
  let last = performance.now()
  let smooth = 0
  const check = (now: number) => {
    smooth = now - last < 25 ? smooth + 1 : 0
    last = now
    if (smooth >= 6 || now > until) resolve()
    else requestAnimationFrame(check)
  }
  requestAnimationFrame(check)
})
const wait = (ms: number) => new Promise<void>(resolve => { window.setTimeout(resolve, ms) })

/**
 * The connection's speed in bytes a second: the browser's own estimate to begin with (where it gives one, at most 10 Mbit/s; 10 is assumed
 * elsewhere), then what the film's downloads find. Kept between visits to the page.
 */
const line = {
  speed: 0,
  now() {
    if (!this.speed) {
      const downlink = (navigator as Navigator & { connection?: { downlink?: number } }).connection?.downlink
      this.speed = (downlink || 10) * 125000
    }
    return this.speed
  },
  found(speed: number) { this.speed = this.now() * .35 + speed * .65 },
}

interface VideoSlot {
  video: HTMLVideoElement
  /** What it holds: 'from-to' for a move, 'opening', or '' when empty. */
  key: string
  /** Resolves true once it can play its video from the first frame. */
  ready: Promise<boolean>
  /** Playing, or giving way at the end of its move: not to be reloaded. */
  busy: boolean
  loads: number
}
interface StillSlot { image: HTMLImageElement; chapter: number; ready: Promise<boolean> }
interface Clip {
  promise: Promise<string>
  controller: AbortController
  variant: FilmVideo
  started: number
  /** Bytes in so far. */
  received: number
  /** Set once it is whole. */
  objectUrl?: string
  used: number
}

export class TowerFilm {
  state: FilmState = 'loading'
  /** The chapter the camera rests on, or last rested on while it moves. */
  chapter = 0
  private move: FilmMove | null = null
  private queued: { chapter: number } | null = null
  private readonly videos: VideoSlot[]
  private readonly stills: StillSlot[]
  private readonly clips = new Map<string, Clip>()
  private readonly warm = new Map<number, HTMLImageElement>()
  private playing: VideoSlot | null = null
  private timers = new Set<number>()
  private frameRequest = 0
  private disposed = false

  /** Lays its stills and videos into `host`, the picture's frame, and takes them out again on dispose(). */
  constructor(
    host: HTMLElement,
    private readonly quality: { video: FilmVideo; still: FilmStill },
    private readonly handlers: FilmHandlers,
  ) {
    this.stills = [0, 1].map(() => {
      const image = document.createElement('img')
      image.className = 'home-film-layer home-film-still'
      image.alt = ''
      image.decoding = 'async'
      image.draggable = false
      host.append(image)
      return { image, chapter: -1, ready: Promise.resolve(false) }
    })
    this.videos = [0, 1, 2].map(() => {
      const video = document.createElement('video')
      video.className = 'home-film-layer home-film-video'
      // Muted and inline, so it may play without a tap, on phones too; never offered as a separate picture or cast.
      video.muted = true
      video.defaultMuted = true
      video.setAttribute('muted', '')
      video.playsInline = true
      video.setAttribute('playsinline', '')
      video.disablePictureInPicture = true
      video.disableRemotePlayback = true
      video.preload = 'auto'
      video.setAttribute('aria-hidden', 'true')
      video.tabIndex = -1
      host.append(video)
      return { video, key: '', ready: Promise.resolve(false), busy: false, loads: 0 }
    })
  }

  /** Fetches the opening, without playing it, while the visitor is still on the section above; start() then sets off at once. `speed` is the
   * connection's, in bytes a second, where the section above has found it (0 where not). */
  prepareOpening(speed: number) {
    if (this.disposed || this.move || this.state !== 'loading') return
    if (speed) line.found(Math.min(speed, 12e6))
    void this.stillFor(0)
    void this.fetchClip(OPENING, BUDGET.ahead).catch(() => undefined)
  }

  /**
   * Whether the film is at its beginning: resting on the opening view, or still flying in to it. A move on from there, under way, has left it.
   */
  get atStart() {
    return this.chapter === 0 && (this.state === 'settled' || this.state === 'loading' || this.move?.kind === 'opening')
  }

  /** Begins with the flight in to the tower, or settles straight on a chapter (the page was opened further down). */
  start(opening: boolean, chapter = 0) {
    if (!opening) {
      this.chapter = chapter
      void this.cut(chapter, 0)
      return
    }
    void this.open()
  }

  /**
   * One gesture: on to the next chapter or back to the one before. While the camera is flying, gestures are dropped, not kept: a chapter
   * is only ever left by a gesture made on it, so several turns of a wheel never carry the visitor past a service unseen.
   */
  step(direction: 1 | -1) {
    if (this.disposed) return
    if (this.move?.kind === 'opening' || this.state === 'loading' || this.state === 'ready') {
      // The visitor wants to go on: the flight in hurries to its arrival, where the opening text waits for them.
      if (this.playing?.key === OPENING) this.playing.video.playbackRate = OPENING_HURRY
      return
    }
    if (this.move || this.state !== 'settled') return
    const to = this.chapter + direction
    if (to < 0 || to > LAST_CHAPTER) return
    void this.fly(to)
  }

  /**
   * Straight to a chapter, from the chapter list: the camera flies there from a neighbour; further, the stills cross-fade. BMS is reached
   * by its own flight from the opening view, waited for as a gesture's is: from anywhere else the stills cross-fade back to the opening
   * view first, and the flight follows.
   */
  goTo(chapter: number) {
    if (this.disposed || chapter < 0 || chapter > LAST_CHAPTER) return
    if (this.move || this.state !== 'settled') {
      this.queued = { chapter }
      if (this.playing && this.move?.to !== chapter) this.playing.video.playbackRate = OPENING_HURRY
      return
    }
    if (chapter === this.chapter) return
    if (chapter === BMS) {
      if (this.chapter === 0) void this.fly(BMS)
      else {
        this.queued = { chapter: BMS }
        void this.cut(0, CUT_SECONDS)
      }
      return
    }
    if (Math.abs(chapter - this.chapter) === 1) void this.fly(chapter, 300)
    else void this.cut(chapter, CUT_SECONDS)
  }

  /** The chapter picked from the list that the film goes on to as soon as it lands, if any. */
  get next() {
    return this.queued?.chapter ?? null
  }

  dispose() {
    this.disposed = true
    this.move = null
    this.queued = null
    cancelAnimationFrame(this.frameRequest)
    this.timers.forEach(timer => window.clearTimeout(timer))
    this.videos.forEach(({ video }) => {
      video.pause()
      video.removeAttribute('src')
      video.load()
      video.remove()
    })
    this.stills.forEach(({ image }) => image.remove())
    this.clips.forEach(clip => {
      clip.controller.abort()
      if (clip.objectUrl) URL.revokeObjectURL(clip.objectUrl)
    })
    this.clips.clear()
    this.warm.clear()
  }

  // ---------- States ----------
  private setState(state: FilmState, move: FilmMove | null) {
    this.state = state
    this.handlers.state(state, this.chapter, move)
  }

  private later(ms: number, task: () => void) {
    const timer = window.setTimeout(() => { this.timers.delete(timer); if (!this.disposed) task() }, ms)
    this.timers.add(timer)
  }

  /** Settled on `chapter`: fetch what may come next, and go on to a chapter picked from the list meanwhile. */
  private settle(chapter: number) {
    this.chapter = chapter
    this.move = null
    this.setState('settled', null)
    this.prepareAround(chapter)
    const queued = this.queued
    this.queued = null
    if (queued) this.goTo(queued.chapter)
  }

  // ---------- The opening ----------
  private async open() {
    const move: FilmMove = { kind: 'opening', from: -1, to: 0, seconds: manifest.opening.seconds }
    this.move = move
    this.setState('loading', move)
    const slot = this.videos[0]
    slot.key = OPENING
    slot.busy = true
    // The first view's still is needed the moment the flight lands; it loads alongside.
    void this.stillFor(0)
    // Already on its way but far from here: it comes lighter rather than late.
    this.hasten(OPENING)
    // Fetched whole first, like the moves: played from memory it never waits on the network mid-flight (streamed, it dropped frames).
    const load = this.fetchClip(OPENING, BUDGET.opening).then(source => (this.move === move ? this.loadVideo(slot, source) : false), () => false)
    const ready = await Promise.race([load, wait(OPENING_PATIENCE).then(() => false)])
    if (this.disposed || this.move !== move) return
    if (!ready) {
      // Too slow, or the video cannot play here: the page settles on the tower without its flight in.
      slot.busy = false
      this.unload(slot)
      this.drop(OPENING)
      this.move = null
      void this.cut(0, CUT_SECONDS)
      return
    }
    this.setState('ready', move)
    await calm(1500)
    if (this.disposed || this.move !== move) return
    // The first move is fetched while the opening plays, so it is there when the visitor first scrolls; it is put into its player once
    // the opening has landed (settle), as starting a second video's decoder mid-flight costs the flight frames.
    this.later(600, () => {
      if (this.move !== move) return
      void this.fetchAhead(0, 1, move.seconds + READING_MARGIN)
      this.warmStill(1)
    })
    void this.play(slot, move, null)
  }

  // ---------- Moves ----------
  private async fly(to: number, maxWait = FALLBACK_WAIT) {
    const from = this.chapter
    const transition = manifest.transitions[Math.min(from, to)]
    const map = to > from ? transition.forward : transition.back
    // The way on can stop at a view on its way (the BMS cutaway), briefly: what its video holds of the stop beyond a beat is passed over.
    const skip = stopOf(map)
    const seconds = (to > from ? transition.seconds : transition.secondsBack) - (skip ? skip.to - skip.at : 0)
    const move: FilmMove = { kind: 'flight', from, to, seconds }
    this.move = move
    const key = `${from}-${to}`
    if (!this.clips.get(key)?.objectUrl) {
      // Whatever else is being fetched gives way to the video now wanted, which comes lighter if it would keep the visitor waiting.
      this.dropUnfinished([key])
      this.hasten(key)
    }
    const slot = this.prepare(from, to, BUDGET.now)
    void this.stillFor(to)
    // The move starts only once its video can play through; until then the view stays as it is, with no sign of waiting.
    const ready = await Promise.race([slot.ready, wait(maxWait).then(() => false)])
    if (this.disposed || this.move !== move) return
    if (!ready) { this.move = null; void this.cut(to, CUT_SECONDS); return }
    // The move after it is fetched during the flight (only fetched: its player is loaded once the camera rests, as in the opening).
    this.later(600, () => {
      if (this.move !== move) return
      void this.fetchAhead(to, to + Math.sign(to - from), move.seconds + READING_MARGIN)
    })
    void this.play(slot, move, map, skip)
  }

  private async play(slot: VideoSlot, move: FilmMove, map: readonly number[] | null, skip: FilmSkip | null = null) {
    const { video } = slot
    slot.busy = true
    this.playing = slot
    video.playbackRate = 1
    this.setState('transitioning', move)
    // The first frame is the view on screen, so the video can take over at once; any video still giving way goes.
    this.videos.forEach(other => { if (other !== slot) this.retire(other) })
    video.classList.remove('is-fading')
    video.classList.add('is-on')
    this.follow(slot, move, map, skip)
    let ended = false
    const end = () => {
      if (ended || this.move !== move) return
      ended = true
      void this.arrive(slot, move)
    }
    video.addEventListener('ended', end, { once: true })
    // Should the end never be signalled (a tab put away mid-move), the film arrives anyway.
    this.later(move.seconds * 1000 / (move.kind === 'opening' ? 1 : video.playbackRate) + 4000, end)
    try {
      await video.play()
    } catch {
      // Refused (a power-saving mode, a blocked autoplay): the stills carry the move instead.
      if (this.move !== move) return
      ended = true
      video.classList.remove('is-on')
      slot.busy = false
      this.playing = null
      this.move = null
      void this.cut(move.to, CUT_SECONDS)
    }
  }

  /**
   * Reports each frame the move puts on screen, with the film time it shows, for the text to follow; and passes over the stretch to skip
   * (the video, fetched whole, goes on from the frame after it at once, the view on screen the same).
   */
  private follow(slot: VideoSlot, move: FilmMove, map: readonly number[] | null, skip: FilmSkip | null) {
    const { video } = slot
    let skipped = 0
    const report = (mediaTime: number) => {
      if (this.move !== move) return false
      let time = mediaTime
      if (skip && !skipped && time >= skip.at) {
        skipped = skip.to - skip.at
        if (time < skip.to) video.currentTime = skip.to
      }
      if (skip && skipped) time = Math.max(time, skip.to)
      const rate = video.playbackRate || 1
      // The move's seconds leave out the stretch skipped, which the video still counts until it is passed.
      this.handlers.frame(map ? filmTimeAt(map, time) : 0, Math.max(0, move.seconds + skipped - time) / rate, move)
      return !video.ended
    }
    if (frameCallbacks) {
      const onFrame = (_now: number, frame: VideoFrameCallbackMetadata) => { if (report(frame.mediaTime)) video.requestVideoFrameCallback(onFrame) }
      video.requestVideoFrameCallback(onFrame)
      return
    }
    const loop = () => { if (report(video.currentTime)) this.frameRequest = requestAnimationFrame(loop) }
    this.frameRequest = requestAnimationFrame(loop)
  }

  /** The camera has arrived: the sharper still of the view takes over from the video's last frame, and the film settles. */
  private async arrive(slot: VideoSlot, move: FilmMove) {
    this.handlers.frame(move.kind === 'opening' ? 0 : manifest.chapters[move.to].rest, 0, move)
    // The still is all but always decoded by now; if it is not, the video's last frame (the same view) stays until the next move.
    const still = await Promise.race([this.stillFor(move.to), wait(1500).then(() => null)])
    if (this.disposed || this.move !== move) return
    this.playing = null
    if (still) {
      this.showStill(still)
      slot.video.classList.add('is-fading')
      slot.video.classList.remove('is-on')
      this.later(SETTLE_FADE + 60, () => this.retire(slot))
    }
    this.settle(move.to)
  }

  /** Takes a video that has played off screen: paused and rewound out of sight, ready for the same move again. */
  private retire(slot: VideoSlot) {
    if (!slot.busy || this.playing === slot) return
    const { video } = slot
    video.classList.remove('is-on', 'is-fading')
    video.pause()
    slot.busy = false
    if (slot.key === OPENING) { this.unload(slot); return }
    if (!video.currentTime) return
    const loads = slot.loads
    slot.ready = new Promise<boolean>(resolve => {
      video.addEventListener('seeked', () => resolve(slot.loads === loads), { once: true })
      video.currentTime = 0
    })
  }

  /** A cross-fade from the view on screen to another chapter's still: for jumps across several chapters, and as a fallback. */
  private async cut(to: number, seconds: number) {
    const from = this.chapter
    const move: FilmMove = { kind: 'cut', from, to, seconds }
    this.move = move
    const still = await this.stillFor(to) ?? await this.stillFor(to)
    if (this.disposed || this.move !== move) return
    if (!still) {
      // The still could not be had (offline): stay where the film is, and give up the chapter picked meanwhile, which would only try again.
      this.move = null
      this.queued = null
      this.settle(from)
      return
    }
    this.setState('transitioning', move)
    this.videos.forEach(slot => this.retire(slot))
    const { image } = still
    image.style.setProperty('--fade', `${seconds}s`)
    image.classList.add('is-top', 'is-fading')
    // Laid in on the next frame, so the fade runs from transparent.
    this.frameRequest = requestAnimationFrame(() => {
      image.classList.add('is-on')
      this.later(seconds * 500, () => { if (this.move === move) this.handlers.frame(manifest.chapters[to].rest, seconds / 2, move) })
      this.later(seconds * 1000 + 30, () => {
        if (this.move !== move) return
        this.showStill(still)
        image.classList.remove('is-top', 'is-fading')
        image.style.removeProperty('--fade')
        this.handlers.frame(manifest.chapters[to].rest, 0, move)
        this.settle(to)
      })
    })
  }

  // ---------- Stills ----------
  /** A still slot holding a chapter's view, decoded; null if it cannot be had. */
  private async stillFor(chapter: number): Promise<StillSlot | null> {
    let slot = this.stills.find(still => still.chapter === chapter)
    if (!slot) {
      // The slot not on screen takes it.
      slot = this.stills.find(still => !still.image.classList.contains('is-on')) ?? this.stills[0]
      const image = slot.image
      slot.chapter = chapter
      image.src = filmStillUrl(this.quality.still, chapter)
      slot.ready = image.decode().then(() => true, () => false)
    }
    const target = slot
    const ready = await target.ready
    if (target.chapter !== chapter) return null
    if (!ready) target.chapter = -1
    return ready ? target : null
  }

  /** Puts a still on screen and takes the other away (under it, so nothing shows between). */
  private showStill(slot: StillSlot) {
    slot.image.classList.add('is-on')
    this.stills.forEach(other => { if (other !== slot) other.image.classList.remove('is-on') })
  }

  /** Fetches and decodes a still ahead, so it is in the browser's cache when a slot asks for it. */
  private warmStill(chapter: number) {
    if (chapter < 0 || chapter > LAST_CHAPTER || this.warm.has(chapter)) return
    const image = new Image()
    image.decoding = 'async'
    image.src = filmStillUrl(this.quality.still, chapter)
    image.decode().catch(() => this.warm.delete(chapter))
    this.warm.set(chapter, image)
    // Only the neighbours of where the film is.
    if (this.warm.size > 4) this.warm.delete(this.warm.keys().next().value as number)
  }

  // ---------- Videos ----------
  /** Gets the moves to both neighbours ready, one download at a time: the one onward, the one after it (fetched only), then the one back. */
  private prepareAround(chapter: number) {
    const here = () => !this.disposed && this.chapter === chapter && !this.move
    this.dropUnfinished([`${chapter}-${chapter + 1}`, `${chapter}-${chapter - 1}`])
    this.warmStill(chapter + 1)
    const prepare = async () => {
      if (chapter < LAST_CHAPTER) await this.prepare(chapter, chapter + 1, BUDGET.reading).ready
      // The one after it has the whole of the next flight to arrive in as well.
      if (here() && chapter < LAST_CHAPTER) await this.fetchAhead(chapter + 1, chapter + 2, BUDGET.reading + manifest.transitions[chapter].seconds)
      if (!here() || chapter === 0) return
      this.prepare(chapter, chapter - 1, BUDGET.reading)
      this.warmStill(chapter - 1)
    }
    void prepare()
  }

  /** The slot holding (or now loading) the move from one chapter to another. */
  private prepare(from: number, to: number, budget: number): VideoSlot {
    const key = `${from}-${to}`
    const holding = this.videos.find(slot => slot.key === key)
    if (holding) return holding
    // Keep the moves around the chapter the film is at; take a slot holding anything else.
    const near = new Set([`${this.chapter}-${this.chapter + 1}`, `${this.chapter}-${this.chapter - 1}`, key])
    const slot = this.videos.find(candidate => !candidate.busy && !near.has(candidate.key))
      ?? this.videos.find(candidate => !candidate.busy && candidate.key !== key)
      ?? this.videos[0]
    slot.key = key
    const loads = ++slot.loads
    slot.ready = this.fetchClip(key, budget)
      .then(source => (slot.loads === loads && !this.disposed ? this.loadVideo(slot, source, loads) : false))
      .catch(() => false)
    void slot.ready.then(ready => { if (!ready && slot.loads === loads) slot.key = '' })
    return slot
  }

  /** Loads a video into a slot; true once it can play through from its first frame. */
  private loadVideo(slot: VideoSlot, source: string, loads = ++slot.loads) {
    const { video } = slot
    return new Promise<boolean>(resolve => {
      const finish = (ready: boolean) => {
        video.removeEventListener('canplaythrough', onReady)
        video.removeEventListener('error', onError)
        resolve(ready && slot.loads === loads && !this.disposed)
      }
      const onReady = () => finish(true)
      const onError = () => finish(false)
      video.addEventListener('canplaythrough', onReady)
      video.addEventListener('error', onError)
      video.src = source
      video.load()
    })
  }

  private unload(slot: VideoSlot) {
    slot.key = ''
    slot.loads++
    slot.ready = Promise.resolve(false)
    slot.video.removeAttribute('src')
    slot.video.load()
  }

  /** The largest size of a video, up to the screen's, that should arrive within `budget` seconds; the lightest if none would. */
  private variantFor(key: string, budget: number): FilmVideo {
    const sizes = clipSizes(key)
    const reach = line.now() * SPEED_MARGIN * budget
    return VARIANTS.slice(0, VARIANTS.indexOf(this.quality.video) + 1).reverse().find(variant => sizes[variant] <= reach) ?? VARIANTS[0]
  }

  /**
   * A video fetched whole into memory, so it can never stall mid-way, in the size that should arrive within `budget` seconds (or in the size
   * it is already here, or on its way, in); the few most recently used are kept.
   */
  private fetchClip(key: string, budget: number) {
    let clip = this.clips.get(key)
    if (!clip) {
      const created: Clip = {
        promise: Promise.resolve(''),
        controller: new AbortController(),
        variant: this.variantFor(key, budget),
        started: performance.now(),
        received: 0,
        used: 0,
      }
      created.promise = this.download(created, clipUrl(created.variant, key))
      created.promise.catch(() => { if (this.clips.get(key) === created) this.clips.delete(key) })
      clip = created
      this.clips.set(key, clip)
    }
    clip.used = performance.now()
    this.trimClips()
    return clip.promise
  }

  private async download(clip: Clip, url: string) {
    const response = await fetch(url, { signal: clip.controller.signal, priority: 'high' })
    if (!response.ok || !response.body) throw new Error(`${response.status} ${url}`)
    const reader = response.body.getReader()
    const parts: BlobPart[] = []
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      parts.push(value)
      clip.received += value.byteLength
    }
    // One from the browser's cache tells nothing about the connection.
    const entry = performance.getEntriesByName(new URL(url, window.location.href).href).pop() as PerformanceResourceTiming | undefined
    if (!entry || entry.transferSize > 0) line.found(clip.received / Math.max(.05, (performance.now() - clip.started) / 1000))
    return (clip.objectUrl = URL.createObjectURL(new Blob(parts, { type: 'video/mp4' })))
  }

  /** Fetches a move's video without putting it into a player; resolves when that is over, whether it came or not. */
  private async fetchAhead(from: number, to: number, budget: number) {
    if (Math.min(from, to) < 0 || Math.max(from, to) > LAST_CHAPTER) return
    await this.fetchClip(`${from}-${to}`, budget).catch(() => undefined)
  }

  /** Breaks off the download of a video that is not whole yet. */
  private drop(key: string) {
    const clip = this.clips.get(key)
    if (!clip || clip.objectUrl) return
    this.clips.delete(key)
    clip.controller.abort()
    // A player that was waiting for it is free again.
    this.videos.forEach(slot => { if (slot.key === key) { slot.key = ''; slot.loads++ } })
  }

  private dropUnfinished(except: string[]) {
    for (const key of [...this.clips.keys()]) if (!except.includes(key)) this.drop(key)
  }

  /** Starts a video that is being waited for again in the lightest size, if the rest of it would take longer than that. */
  private hasten(key: string) {
    const clip = this.clips.get(key)
    if (!clip || clip.objectUrl || clip.variant === VARIANTS[0]) return
    const sizes = clipSizes(key)
    const elapsed = (performance.now() - clip.started) / 1000
    const speed = elapsed > .5 && clip.received ? clip.received / elapsed : line.now()
    const left = (sizes[clip.variant] - clip.received) / speed
    if (left < HASTEN_AFTER || sizes[VARIANTS[0]] / speed > left * .7) return
    line.found(speed)
    this.drop(key)
  }

  private trimClips() {
    if (this.clips.size <= KEEP_CLIPS) return
    const inUse = new Set(this.videos.map(slot => slot.video.currentSrc || slot.video.src))
    const oldest = [...this.clips.entries()]
      .filter(([, clip]) => clip.objectUrl && !inUse.has(clip.objectUrl))
      .sort(([, a], [, b]) => a.used - b.used)
    for (const [key, clip] of oldest.slice(0, this.clips.size - KEEP_CLIPS)) {
      if (clip.objectUrl) URL.revokeObjectURL(clip.objectUrl)
      this.clips.delete(key)
    }
  }
}
