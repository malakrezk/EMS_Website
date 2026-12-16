// Measures how the last frame of one clip sits against the first frame of the next: the zoom and shift that lay the first over the
// second. The clips of the tower journey were generated one by one from start and end pictures, so each join is a few pixels out;
// scripts/tower-film/build.mjs eases that difference away over the frames around the join.
import { execFileSync } from 'node:child_process'

const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg'

/** One frame of a clip as greyscale bytes, cover-cropped to 16:9 at the given size. */
export function greyFrame(file, index, width, height) {
  const filter = `select=eq(n\\,${index}),scale=${width}:${height}:force_original_aspect_ratio=increase:flags=area,crop=${width}:${height},format=gray`
  return execFileSync(ffmpeg, ['-v', 'error', '-i', file, '-vf', filter, '-frames:v', '1', '-f', 'rawvideo', '-'], { maxBuffer: width * height * 4 })
}

// Mean absolute difference between `to` and `from` enlarged by `scale` about the centre and moved by (dx, dy), over the middle of the
// frame (the edges are where a moved picture runs out).
function cost(from, to, width, height, scale, dx, dy, step) {
  const cx = width / 2
  const cy = height / 2
  const marginX = Math.round(width * .12)
  const marginY = Math.round(height * .12)
  let total = 0
  let count = 0
  for (let y = marginY; y < height - marginY; y += step) {
    const sy = cy + (y - cy - dy) / scale
    const y0 = Math.floor(sy)
    if (y0 < 0 || y0 >= height - 1) continue
    const fy = sy - y0
    for (let x = marginX; x < width - marginX; x += step) {
      const sx = cx + (x - cx - dx) / scale
      const x0 = Math.floor(sx)
      if (x0 < 0 || x0 >= width - 1) continue
      const fx = sx - x0
      const at = y0 * width + x0
      const value = (from[at] * (1 - fx) + from[at + 1] * fx) * (1 - fy) + (from[at + width] * (1 - fx) + from[at + width + 1] * fx) * fy
      total += Math.abs(value - to[y * width + x])
      count++
    }
  }
  return count ? total / count : Infinity
}

/**
 * The zoom and shift that lay frame `from` over frame `to`. The shift is returned as a share of the frame's width and height.
 * `error` is the mean difference that remains (0 to 255) and `before` the difference with no correction at all.
 */
export function register(from, to, width, height) {
  let best = { scale: 1, dx: 0, dy: 0, error: cost(from, to, width, height, 1, 0, 0, 2) }
  const before = best.error
  // Coarse to fine: each pass searches around the best of the pass before with a finer step.
  const passes = [
    { scales: .08, scaleStep: .01, reach: 20, shiftStep: 2, step: 3 },
    { scales: .01, scaleStep: .0025, reach: 3, shiftStep: 1, step: 2 },
    { scales: .0025, scaleStep: .0005, reach: 1, shiftStep: .25, step: 1 },
  ]
  for (const pass of passes) {
    const centre = best
    for (let scale = centre.scale - pass.scales; scale <= centre.scale + pass.scales + 1e-9; scale += pass.scaleStep) {
      for (let dy = centre.dy - pass.reach; dy <= centre.dy + pass.reach + 1e-9; dy += pass.shiftStep) {
        for (let dx = centre.dx - pass.reach; dx <= centre.dx + pass.reach + 1e-9; dx += pass.shiftStep) {
          const error = cost(from, to, width, height, scale, dx, dy, pass.step)
          if (error < best.error) best = { scale, dx, dy, error }
        }
      }
    }
  }
  return { scale: Number(best.scale.toFixed(4)), dx: Number((best.dx / width).toFixed(5)), dy: Number((best.dy / height).toFixed(5)), error: Number(best.error.toFixed(2)), before: Number(before.toFixed(2)) }
}
