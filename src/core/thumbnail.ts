export interface Size {
  width: number
  height: number
}

/**
 * Scale a size down so its longer side is at most `max`, keeping the aspect ratio.
 * Never scales up. Both sides are whole numbers of at least 1.
 */
export function fitWithin(width: number, height: number, max: number): Size {
  const valid = Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0 && max >= 1
  if (!valid) return { width: 1, height: 1 }
  const longSide = Math.max(width, height)
  if (longSide <= max) return { width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(height)) }
  const scale = max / longSide
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}
