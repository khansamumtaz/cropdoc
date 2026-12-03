/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// Vitest replaces CSS imports with an empty string, so the stylesheets are read from disk.
const srcDir = new URL('./', import.meta.url)
const stylesheets = readdirSync(srcDir)
  .filter((name) => name.endsWith('.css'))
  .map((name) => ({ name, css: readFileSync(new URL(name, srcDir), 'utf8') }))

const NO_PREFERENCE = /@media\s*\(\s*prefers-reduced-motion\s*:\s*no-preference\s*\)/
const MOTION_PROPERTY = /^(-webkit-)?(animation|transition)(-[a-z-]+)?$/

interface Declaration {
  property: string
  /** The headers of every block this declaration is inside, outermost first (for example "@media ..."). */
  context: string[]
}

/** A small CSS reader: lists each declaration with the blocks around it, and each @keyframes block. */
function read(css: string): { declarations: Declaration[]; keyframes: { header: string; context: string[] }[] } {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const stack: string[] = []
  const declarations: Declaration[] = []
  const keyframes: { header: string; context: string[] }[] = []
  let current = ''

  const record = () => {
    const text = current.trim()
    current = ''
    const colon = text.indexOf(':')
    if (text !== '' && colon > 0 && !text.startsWith('@')) {
      declarations.push({ property: text.slice(0, colon).trim().toLowerCase(), context: [...stack] })
    }
  }

  for (const char of source) {
    if (char === '{') {
      const header = current.trim()
      current = ''
      if (header.startsWith('@keyframes') || header.startsWith('@-webkit-keyframes')) {
        keyframes.push({ header, context: [...stack] })
      }
      stack.push(header)
    } else if (char === '}') {
      record()
      stack.pop()
    } else if (char === ';') {
      record()
    } else {
      current += char
    }
  }
  return { declarations, keyframes }
}

describe('the CSS reader used by this test', () => {
  it('finds a declaration and the media query around it', () => {
    const { declarations } = read('.a { color: red } @media (x) { .b { animation: spin 1s; margin: 0 } }')
    expect(declarations).toEqual([
      { property: 'color', context: ['.a'] },
      { property: 'animation', context: ['@media (x)', '.b'] },
      { property: 'margin', context: ['@media (x)', '.b'] },
    ])
  })

  it('would flag an animation outside the no-preference block', () => {
    const bad = read('.a { animation: spin 1s } @media (prefers-reduced-motion: no-preference) { .b { animation: spin 1s } }')
    const outside = bad.declarations.filter((d) => MOTION_PROPERTY.test(d.property) && !d.context.some((c) => NO_PREFERENCE.test(c)))
    expect(outside.map((d) => d.context)).toEqual([['.a']])
  })
})

describe('motion (prefers-reduced-motion)', () => {
  it('reads the stylesheets', () => {
    expect(stylesheets.map((s) => s.name)).toEqual(expect.arrayContaining(['App.css', 'execution.css', 'haunted.css', 'index.css']))
  })

  it.each(stylesheets)('animates only transform and opacity (and filter) inside the keyframes of $name', ({ css }) => {
    const { declarations } = read(css)
    const inKeyframes = declarations.filter((d) => d.context.some((c) => /^@(-webkit-)?keyframes/.test(c)))
    const allowed = new Set(['transform', 'opacity', 'filter', 'animation-timing-function'])
    expect(inKeyframes.filter((d) => !allowed.has(d.property)).map((d) => d.property)).toEqual([])
  })

  it.each(stylesheets)('has every animation and transition in $name inside the no-preference block', ({ css }) => {
    const { declarations } = read(css)
    const outside = declarations.filter((d) => MOTION_PROPERTY.test(d.property) && !d.context.some((c) => NO_PREFERENCE.test(c)))
    expect(outside).toEqual([])
  })

  it.each(stylesheets)('has every @keyframes in $name inside the no-preference block', ({ css }) => {
    const { keyframes } = read(css)
    const outside = keyframes.filter((k) => !k.context.some((c) => NO_PREFERENCE.test(c)))
    expect(outside.map((k) => k.header)).toEqual([])
  })

  it('actually has the Haunted Field animations, so this test is not empty', () => {
    const haunted = stylesheets.find((s) => s.name === 'haunted.css')!
    const { declarations, keyframes } = read(haunted.css)
    const animated = declarations.filter((d) => d.property === 'animation')
    expect(animated.length).toBeGreaterThanOrEqual(6)
    expect(keyframes.map((k) => k.header.replace('@keyframes', '').trim()).sort()).toEqual(
      ['glow-pulse', 'lantern-sweep', 'leafy-float', 'mist-drift', 'mist-drift-back', 'twinkle'].sort(),
    )
  })

  it('does not use JavaScript timers or animation libraries for the theme', () => {
    // All theme animation is CSS only. These components are plain SVG and CSS classes.
    const components = [
      'ui/components/Leafy.tsx',
      'ui/components/Mist.tsx',
      'ui/components/Sparkles.tsx',
      'ui/components/DoctorBlight.tsx',
      'ui/components/WaxSeal.tsx',
      'ui/screens/ExecutionScreen.tsx',
    ]
    for (const file of components) {
      const source = readFileSync(new URL(file, srcDir), 'utf8')
      expect(source, file).not.toMatch(/setInterval|setTimeout|requestAnimationFrame|framer-motion|animate\(/)
    }
  })
})

describe('the Execution verdict sequence (execution.css)', () => {
  // Comments removed first: the header comment names the media query, which would fool the split below.
  const css = stylesheets.find((s) => s.name === 'execution.css')!.css.replace(/\/\*[\s\S]*?\*\//g, '')
  const noPreferenceAt = css.search(NO_PREFERENCE)
  const base = css.slice(0, noPreferenceAt)
  const motion = css.slice(noPreferenceAt)

  /** Every `animation: name duration easing delay fill;` declaration in the motion block. */
  const animations = [...motion.matchAll(/animation:\s*([a-z-]+)\s+([\d.]+)s\s+(var\([^)]+\)|[a-z-]+)\s+([\d.]+)s\s+([a-z-]+)\s*;/g)].map((m) => ({
    name: m[1],
    duration: Number(m[2]),
    delay: Number(m[4]),
    fill: m[5],
  }))

  it('has exactly the five sequence steps, and the motion block is the last thing in the file', () => {
    expect(noPreferenceAt).toBeGreaterThan(0)
    expect(animations.map((a) => a.name).sort()).toEqual(['lens-amber-out', 'lens-red-in', 'seal-drop', 'seal-shake', 'seal-word'])
    expect(motion.match(/@media/g)).toHaveLength(1)
  })

  it('takes about 1.5 seconds in total and plays once', () => {
    const total = Math.max(...animations.map((a) => a.delay + a.duration))
    expect(total).toBeGreaterThanOrEqual(1.3)
    expect(total).toBeLessThanOrEqual(1.6)
    for (const a of animations) expect(a.fill, a.name).toBe('both') // holds the first and last frame
    expect(motion).not.toMatch(/infinite|animation-iteration-count/)
  })

  it('changes the lenses by cross-fading two layers (opacity), not by animating the colour', () => {
    const { keyframes, declarations } = read(css)
    expect(keyframes.map((k) => k.header)).toEqual(expect.arrayContaining(['@keyframes lens-amber-out', '@keyframes lens-red-in']))
    const lens = declarations.filter((d) => d.context.some((c) => /^@keyframes lens-/.test(c)))
    expect(new Set(lens.map((d) => d.property))).toEqual(new Set(['opacity']))
  })

  it('shakes the seal sideways with the direction token, so it mirrors in Urdu', () => {
    const shake = /@keyframes seal-shake\s*\{[\s\S]*?\n {2}\}/.exec(motion)![0]
    expect(shake).toContain('var(--dir)')
    expect(shake).not.toMatch(/translateX\(-?\d+px\)/)
    expect(shake).not.toMatch(/translateY|rotate|scale/)
  })

  it('has no flash: the sequence does not fill the screen or change the page background', () => {
    expect(motion).not.toMatch(/background|position:\s*fixed|100vw|100vh|100dvh/)
  })

  it('leaves the finished look as the default: red lenses, the seal and its word are visible without animation', () => {
    expect(base).not.toMatch(/animation|@keyframes/)
    expect(base).toMatch(/\.doctor\[data-mood='sentencing'\] \.glow-red\s*\{\s*opacity:\s*1;/)
    expect(base).toMatch(/\.doctor \.glow\s*\{\s*opacity:\s*0;/) // the amber layer is off in the finished look
    for (const hidden of ['.seal', '.seal__text', '.seal-slot', '.doctor']) {
      const body = new RegExp(`(^|\\})\\s*${hidden.replace('.', '\\.')}\\s*\\{([^}]*)\\}`, 'm').exec(base)?.[2] ?? ''
      expect(body, hidden).not.toMatch(/opacity|visibility|display:\s*none|transform:\s*scale\(0/)
    }
  })

  it('does not replay for a scan opened from the history', () => {
    expect(motion).toMatch(/\.verdict:not\(\.verdict--still\)/)
    for (const a of animations) {
      const rule = new RegExp(`([^{}]+)\\{[^{}]*animation:\\s*${a.name}\\b`).exec(motion)
      expect(rule?.[1], a.name).toContain(':not(.verdict--still)')
    }
  })

  it('has no letter-spacing on the Urdu seal word, because it breaks joining', () => {
    expect(base).toMatch(/:lang\(ur\) \.seal__text\s*\{[^}]*letter-spacing:\s*0;/)
  })
})
