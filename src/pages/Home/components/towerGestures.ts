/**
 * Turns the wheel, a trackpad, a finger and the keyboard into whole steps for the Home hero's chapter film: one gesture, one step,
 * however long its glide goes on. While the hero has the page (it says so through `owns`) the events are caught before the page's smooth
 * scrolling sees them, so the page holds still; when it does not, or when the hero lets a gesture go (`passes`, past its last chapter)
 * they are left to scroll the page as usual.
 *
 * Telling wheel gestures apart: a trackpad swipe is followed by its glide, a stream of dwindling deltas that can arrive in fits, and the
 * whole is one gesture. After a pause of GESTURE_GAP ms a wheel event starts a new gesture only if it is a turn of a mouse wheel
 * (WHEEL_NOTCH px or more) or larger than the one before (a new swipe rising, not a glide dwindling); after REST_GAP ms any event does
 * (a glide's tail can arrive late when the page has been busy, so a shorter pause alone does not make it a new gesture).
 * Within a gesture whose glide has died down, a sudden rise is a new swipe too. A gesture must travel WHEEL_TRAVEL px (a finger
 * SWIPE_TRAVEL px) before it counts, so a nudge does nothing.
 */
const GESTURE_GAP = 200
const REST_GAP = 1500
/** After the film has settled, a wheel that is still being turned must pause this long, in ms, before a turn counts as a new gesture. */
const SETTLE_GAP = 500
const WHEEL_NOTCH = 50
const WHEEL_TRAVEL = 16
const SWIPE_TRAVEL = 36

export type Direction = 1 | -1

export interface TowerGestureOptions {
  /** Whether the hero has the page now (it fills the screen and is running). */
  owns: () => boolean
  /** Whether a fresh gesture in this direction should scroll the page instead (on past the last chapter, or back before the first). */
  passes: (direction: Direction) => boolean
  /** One whole step, forward or back. */
  step: (direction: Direction, source: 'wheel' | 'touch' | 'key') => void
  /** A key asked to go on past the last chapter, or back before the first: the hero carries the page there itself. */
  release: (direction: Direction) => void
}

/** Listens until `signal` aborts. */
export function listenForTowerGestures({ owns, passes, step, release }: TowerGestureOptions, signal: AbortSignal) {
  let lastWheel = 0
  let wheelTravel = 0
  let wheelDirection = 0
  let wheelSpent = false
  /** Whether the gesture under way scrolls the page rather than the film (it began at the film's end, or its start, going out of it). */
  let wheelPassing = false
  /** The size of the gesture's last wheel event and of its largest. */
  let wheelLast = 0
  let wheelPeak = 0
  /** Whether the film has just settled and the wheel has not paused since: its turns still belong to the scroll that brought it here. */
  let settling = false
  let touchY: number | null = null
  let touchX = 0
  let touchSpent = false
  /** Whether the hero has the touch under way: unknown until it has moved. */
  let touchOwned: boolean | null = null

  /** Treats the gesture under way as used up: it moves the film no further, only a new one does. */
  const spend = (direction: Direction) => {
    settling = true
    wheelSpent = true
    wheelPassing = false
    wheelDirection = direction
    lastWheel = performance.now()
    // As if at its height, so the rest of it reads as its glide.
    wheelLast = wheelPeak = 1000
    touchSpent = true
  }

  window.addEventListener('wheel', event => {
    if (event.ctrlKey || !owns()) return
    const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaMode === 2 ? event.deltaY * window.innerHeight : event.deltaY
    if (Math.abs(event.deltaX) > Math.abs(delta)) return
    // Timed by when the device sent the event, not when the page got to it: while a move starts the page can be busy for a moment,
    // and the rest of a glide, held back meanwhile, must not read as a pause and so as a second gesture.
    const now = event.timeStamp
    const gap = now - lastWheel
    const direction = Math.sign(delta)
    const size = Math.abs(delta)
    const fresh = (direction !== 0 && direction !== wheelDirection)
      || gap > REST_GAP
      || (gap > GESTURE_GAP && ((size >= WHEEL_NOTCH && (!settling || gap > SETTLE_GAP)) || size > wheelLast * 1.2 + 1))
      || (wheelSpent && wheelLast < wheelPeak * .5 && size > wheelLast * 1.5 + 3)
    if (fresh) {
      settling = false
      wheelSpent = false
      wheelTravel = 0
      wheelDirection = direction
      wheelPeak = 0
      wheelPassing = direction !== 0 && passes(direction > 0 ? 1 : -1)
    }
    lastWheel = now
    wheelLast = size
    wheelPeak = Math.max(wheelPeak, size)
    // A gesture that began by leaving the film scrolls the page, all of it, glide included.
    if (wheelPassing) return
    event.preventDefault()
    event.stopImmediatePropagation()
    if (wheelSpent || direction === 0) return
    wheelTravel += size
    if (wheelTravel >= WHEEL_TRAVEL) { wheelSpent = true; step(direction > 0 ? 1 : -1, 'wheel') }
  }, { capture: true, passive: false, signal })

  window.addEventListener('touchstart', event => {
    if (event.touches.length !== 1 || !owns()) { touchY = null; return }
    touchY = event.touches[0].clientY
    touchX = event.touches[0].clientX
    touchSpent = false
    touchOwned = null
  }, { capture: true, passive: true, signal })
  window.addEventListener('touchmove', event => {
    if (event.touches.length !== 1 || !owns()) return
    // A drag that began elsewhere on the page and has brought it to the film is held there, and spent.
    if (touchY === null) { touchY = event.touches[0].clientY; touchX = event.touches[0].clientX; touchSpent = true; touchOwned = true }
    const travel = touchY - event.touches[0].clientY
    const across = Math.abs(event.touches[0].clientX - touchX)
    if (touchOwned === null) {
      if (Math.max(across, Math.abs(travel)) < 6) return
      // Sideways drags stay the page's (and the browser's); so does a swipe out of the film, past its last chapter or before its first.
      touchOwned = across <= Math.abs(travel) && !passes(travel > 0 ? 1 : -1)
    }
    if (!touchOwned) return
    event.preventDefault()
    event.stopImmediatePropagation()
    if (!touchSpent && Math.abs(travel) >= SWIPE_TRAVEL) { touchSpent = true; step(travel > 0 ? 1 : -1, 'touch') }
  }, { capture: true, passive: false, signal })
  window.addEventListener('touchend', () => { touchY = null; touchOwned = null }, { capture: true, passive: true, signal })
  window.addEventListener('touchcancel', () => { touchY = null; touchOwned = null }, { capture: true, passive: true, signal })

  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || !owns()) return
    const target = event.target instanceof Element ? event.target : null
    if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
    const space = event.key === ' ' || event.key === 'Spacebar'
    // Space on a focused link or button presses it, as it should.
    if (space && target?.closest('a, button, [role="button"]')) return
    const forward = event.key === 'ArrowDown' || event.key === 'PageDown' || (space && !event.shiftKey)
    const back = event.key === 'ArrowUp' || event.key === 'PageUp' || (space && event.shiftKey)
    if (!forward && !back) return
    event.preventDefault()
    if (event.repeat) return
    const direction = forward ? 1 : -1
    if (passes(direction)) release(direction)
    else step(direction, 'key')
  }, { signal })

  // Arriving from the page above or below, the scroll that brought the page here is spent: the film moves on the next one.
  let wasOwned = owns()
  let lastY = window.scrollY
  window.addEventListener('scroll', () => {
    const now = owns()
    const direction = window.scrollY >= lastY ? 1 : -1
    lastY = window.scrollY
    if (now && !wasOwned) spend(direction)
    wasOwned = now
  }, { passive: true, signal })

  return { spend }
}
