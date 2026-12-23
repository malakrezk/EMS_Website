import manifest from '../openingFilm.json'

/**
 * Plays the film of the Home page's first section (OpeningFilmHero): five minutes, over and over, with sound when allowed.
 *
 * The film comes in parts (scripts/opening-film/build.mjs), cut where the film itself cuts, and streams: the part on screen plays in one
 * of two players while the next is made ready in the other, so one takes over from the other between two shots. The change from the end back
 * to the beginning goes the same way, from the film's closing black. If the connection cannot keep up with the 1080p film, the 720p one
 * takes over from the same moment, with the last picture left on screen until it is there.
 *
 * The sound is the film's own, in the same files. Only the player on screen is ever heard; turning the sound on or off fades its volume
 * and leaves the playing alone, and the film falls silent before it stops.
 */
export type OpeningFilmVariant = 'hd' | 'sd'

const asset = (file: string) => `${manifest.base}/${file}?v=${manifest.version}`
export const openingPoster = (phone: boolean) => ({ src: asset(phone ? 'poster-phone.webp' : 'poster.webp'), ...(phone ? manifest.posterPhone : manifest.poster) })

/** The next part is fetched once this much of the one playing is left, in seconds. */
const NEXT_AHEAD = 25
/** With this much of the film in hand, in seconds, the connection has room for what comes after this section too. */
const AHEAD = 5
/** The film is taken to be too heavy for the connection once it has kept the visitor waiting this long, in ms: at the start, and later on. */
const PATIENCE = { start: 3500, later: 1200 }
/** How long the sound takes to come or go, in ms. Phones that keep the volume to themselves (iOS) switch it instead. */
const FADE = 450
/** A pause this soon after the sound came on, in ms, is the browser refusing it. */
const REFUSED = 400

/** 1080p unless the visitor asks to save data. The browser's own estimate of the connection is no guide: on a first visit it is a guess. */
function pickVariant(): OpeningFilmVariant {
  return (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ? 'sd' : 'hd'
}

export interface OpeningFilmHandlers {
  /** Whether it is meant to be playing: the visitor's choice, and the browser's leave to play by itself. */
  playing: (playing: boolean) => void
  /** Whether its sound is on: off too when the browser will not let it play with sound yet, and it goes on muted. */
  sound: (on: boolean) => void
  /**
   * Enough of it is in hand to play on without the whole connection (or it cannot be had): other things may be fetched now. With the
   * connection's speed, in bytes a second, that the film leaves over, if it has found it.
   */
  ahead: (speed?: number) => void
}

export class OpeningFilm {
  private variant = pickVariant()
  private part = 0
  private on = 0
  /** The part each player holds, as 'variant-part', or '' when empty. */
  private readonly holds = ['', '']
  private wanted = false
  private visible = true
  /** The visitor wants its sound, and enough of it is in view to be heard. */
  private sound = false
  private blockedSound = false
  private near = true
  private fading = 0
  private unmutedAt = 0
  private told = false
  private timer = 0
  private changing = false
  /** When the part on screen was first asked for. */
  private asked = 0
  private readonly listeners = new AbortController()

  constructor(private readonly players: readonly HTMLVideoElement[], private readonly handlers: OpeningFilmHandlers) {
    const { signal } = this.listeners
    players.forEach((video, index) => {
      // Only the standby player starts muted. sync() applies the visitor's choice before play().
      video.defaultMuted = index !== this.on
      video.muted = video.defaultMuted
      video.disableRemotePlayback = true
      video.addEventListener('playing', () => this.show(index), { signal })
      video.addEventListener('timeupdate', () => this.follow(index), { signal })
      video.addEventListener('progress', () => this.follow(index), { signal })
      video.addEventListener('waiting', () => { if (index === this.on) this.watch(PATIENCE.later) }, { signal })
      video.addEventListener('ended', () => { if (index === this.on) this.next() }, { signal })
      video.addEventListener('error', () => { if (index === this.on) this.tell() }, { signal })
      video.addEventListener('pause', () => this.stopped(index), { signal })
      // Started again from outside the page (a headset, the keyboard's media keys).
      video.addEventListener('play', () => {
        if (index !== this.on || video.paused) return
        if (!this.visible) video.pause()
        else if (!this.wanted) this.want(true)
      }, { signal })
    })
  }

  /** The visitor wants it to play, or not. */
  want(wanted: boolean) {
    if (wanted && !this.wanted) this.retrySound()
    this.wanted = wanted
    this.handlers.playing(wanted)
    this.sync()
  }

  /** The visitor wants its sound, or not. The film plays on either way. */
  setSound(on: boolean) {
    this.blockedSound = false
    this.sound = on
    this.handlers.sound(on)
    // Safari lets a player be heard once the visitor has asked for it, player by player: the other one is asked for in the same click.
    if (on) this.players.forEach((video, index) => { if (index !== this.on && video.muted) { video.muted = false; video.muted = true } })
    this.voice()
  }

  /**
   * The visitor has touched the page (a click or a key, wherever it is), so the browser now lets the film be heard: the sound it refused at
   * the start comes on, at once if the film is in view, or as it comes back into view.
   */
  retrySound() {
    if (this.blockedSound) this.setSound(true)
  }

  /** On screen, or scrolled away: it plays only while it can be seen, and is heard only while it is `near`, so it is silent by the time it stops. */
  see(visible: boolean, near = visible) {
    if (visible === this.visible && near === this.near) return
    const changed = visible !== this.visible
    this.visible = visible
    this.near = near
    if (changed) this.sync()
    else this.voice()
  }

  dispose() {
    this.listeners.abort()
    window.clearTimeout(this.timer)
    window.clearTimeout(this.fading)
    this.players.forEach((video, index) => this.empty(video, index))
  }

  private sync() {
    const video = this.players[this.on]
    if (!this.wanted || !this.visible) {
      window.clearTimeout(this.timer)
      this.fade(0, () => this.players.forEach(player => player.pause()))
      return
    }
    const key = `${this.variant}-${this.part + 1}`
    if (!this.holds[this.on]) {
      video.muted = !this.sound || !this.near
      video.volume = 1
      this.unmutedAt = this.asked = performance.now()
      this.load(this.on, key)
    }
    if (video.readyState < 3) this.watch(video.classList.contains('is-on') ? PATIENCE.later : PATIENCE.start)
    this.voice()
    this.play(video)
  }

  /** Brings the sound to where it should be: on while the film is wanted, seen and heard. */
  private voice() {
    if (!this.wanted || !this.visible) return
    this.fade(this.sound && this.near ? 1 : 0)
  }

  /** Fades the player on screen in or out, muting it at the end, then does `then`. A new fade takes over from one under way. */
  private fade(to: 0 | 1, then?: () => void) {
    window.clearTimeout(this.fading)
    const video = this.players[this.on]
    if (to === 0 && video.muted) { then?.(); return }
    if (to === 1 && video.muted) {
      video.volume = video.paused && video.currentTime === 0 ? 1 : 0
      video.muted = false
      this.unmutedAt = performance.now()
    }
    const from = video.volume
    const span = FADE * Math.abs(to - from)
    const began = performance.now()
    const step = () => {
      const share = span ? Math.min(1, (performance.now() - began) / span) : 1
      video.volume = from + (to - from) * share
      if (share < 1) { this.fading = window.setTimeout(step, 16); return }
      if (to === 0) video.muted = true
      then?.()
    }
    step()
  }

  /** The sound goes over to the other player with the picture, as loud as it was. */
  private pass(from: HTMLVideoElement, to: HTMLVideoElement) {
    to.volume = from.volume
    to.muted = from.muted
    from.muted = true
  }

  /**
   * The browser will not have it heard before the visitor has touched the page: it goes on muted, the sound button showing it so, and the
   * sound comes on at the visitor's first click or key (retrySound).
   */
  private hush(video: HTMLVideoElement) {
    window.clearTimeout(this.fading)
    video.muted = true
    this.blockedSound = true
    this.sound = false
    this.handlers.sound(false)
    this.play(video)
  }

  /** A player has stopped. Where nothing here stopped it, the browser refused its sound, or it was paused from outside the page. */
  private stopped(index: number) {
    const video = this.players[index]
    if (index !== this.on || !video.paused || video.ended || video.error || !this.holds[index] || !this.wanted || !this.visible || document.hidden) return
    if (!video.muted && performance.now() - this.unmutedAt < REFUSED) this.hush(video)
    else this.want(false)
  }

  private play(video: HTMLVideoElement) {
    const heard = !video.muted
    video.play().catch((error: unknown) => {
      // Refused (a power-saving mode): the poster stays, and the button offers to play it. Anything else is a play() a pause overtook.
      if (this.listeners.signal.aborted || !(error instanceof DOMException) || error.name !== 'NotAllowedError') return
      // Refused for its sound alone: it goes on without.
      if (heard) { if (!video.muted) this.hush(video); return }
      this.want(false)
      this.tell()
    })
  }

  private load(index: number, key: string) {
    this.holds[index] = key
    this.players[index].src = asset(`${key}.mp4`)
    this.players[index].load()
  }

  private empty(video: HTMLVideoElement, index: number) {
    this.holds[index] = ''
    video.pause()
    video.removeAttribute('src')
    video.load()
  }

  /** A player has its picture moving: it comes on screen, over the other, which then goes. */
  private show(index: number) {
    if (index !== this.on) return
    window.clearTimeout(this.timer)
    const video = this.players[index]
    const reveal = () => {
      if (index !== this.on) return
      video.classList.add('is-on')
      this.players.forEach((other, at) => { if (at !== index) { other.pause(); other.classList.remove('is-on') } })
    }
    if (video.classList.contains('is-on')) return
    if ('requestVideoFrameCallback' in video) video.requestVideoFrameCallback(reveal)
    else reveal()
  }

  /** Follows the player on screen: what is in hand, and when to get the next part ready. */
  private follow(index: number) {
    if (index !== this.on) return
    const video = this.players[index]
    if (!video.duration) return
    const { buffered, currentTime } = video
    const end = buffered.length ? buffered.end(buffered.length - 1) : 0
    if (end - currentTime > AHEAD && !this.told) {
      const bytes = manifest.bitrate[this.variant] / 8
      const speed = end * bytes / Math.max(.1, (performance.now() - this.asked) / 1000)
      this.tell(Math.max(speed * .3, speed - bytes))
    }
    if (video.duration - currentTime > NEXT_AHEAD || this.changing) return
    const spare = 1 - this.on
    const key = `${this.variant}-${(this.part + 1) % manifest.parts + 1}`
    if (this.holds[spare] !== key) this.load(spare, key)
  }

  private next() {
    this.part = (this.part + 1) % manifest.parts
    this.pass(this.players[this.on], this.players[1 - this.on])
    this.on = 1 - this.on
    this.changing = false
    const key = `${this.variant}-${this.part + 1}`
    if (this.holds[this.on] !== key) this.load(this.on, key)
    else if (this.players[this.on].currentTime > 0) this.players[this.on].currentTime = 0
    this.sync()
  }

  /** Goes over to the lighter film if the one playing is still waiting after `patience` ms. */
  private watch(patience: number) {
    window.clearTimeout(this.timer)
    if (this.variant === 'sd') return
    this.timer = window.setTimeout(() => {
      const video = this.players[this.on]
      if (video.readyState >= 3 || !this.wanted || !this.visible) return
      const at = video.currentTime
      this.variant = 'sd'
      this.changing = true
      const heavy = this.on
      this.asked = performance.now()
      this.on = 1 - heavy
      // Nothing of it on screen yet: its download ends at once, and leaves the connection to the lighter one.
      if (!video.classList.contains('is-on')) this.empty(video, heavy)
      const light = this.players[this.on]
      this.load(this.on, `sd-${this.part + 1}`)
      if (at > 0) light.currentTime = at
      this.pass(video, light)
      this.voice()
      light.addEventListener('playing', () => {
        this.changing = false
        // Its picture stays up until the lighter one has taken over; its download ends then.
        window.setTimeout(() => { if (this.on !== heavy && this.holds[heavy].startsWith('hd')) this.empty(this.players[heavy], heavy) }, 400)
      }, { once: true, signal: this.listeners.signal })
      this.play(light)
    }, patience)
  }

  private tell(speed?: number) {
    if (this.told) return
    this.told = true
    this.handlers.ahead(speed)
  }
}
