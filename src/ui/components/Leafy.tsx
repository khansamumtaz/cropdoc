import { useId } from 'react'
import type { Mood } from '../../core/leafyMood'
import { useI18n } from '../../i18n/i18nContext'
import { LEAFY_TITLE_KEYS } from '../../i18n/leafyTitles'

// Palette (see .kiro/steering/product.md). No red anywhere: Leafy is never scary.
const INK = '#24332b'
const LAVENDER = '#b9a7e8'
const LEAF = '#3e8e5a'
const LEAF_DARK = '#2f7a4b'
const SAGE = '#cfe3d6'
const LANTERN = '#f6d58e'
const GOLD = '#c9a24b'
const DROP = '#dcd3f6'

/** How far the leaf tilts for each mood, in degrees (positive droops to one side). */
const LEAF_TILT: Record<Mood, number> = {
  happy: 0,
  thinking: -10,
  celebrating: 12,
  concerned: 38,
  oops: -22,
}

/** Soft rounded arm. */
function Arm({ cx, cy, angle }: { cx: number; cy: number; angle: number }) {
  return <ellipse cx={cx} cy={cy} rx="7" ry="12" transform={`rotate(${angle} ${cx} ${cy})`} fill="#ffffff" stroke={LAVENDER} strokeWidth="3" />
}

/** Small round hand drawn in front of the body. */
function Hand({ cx, cy }: { cx: number; cy: number }) {
  return <circle cx={cx} cy={cy} r="7.5" fill="#ffffff" stroke={LAVENDER} strokeWidth="3" />
}

/** The lantern Leafy holds while she is thinking. Its glow shows she is busy looking at the leaf. */
function Lantern() {
  return (
    <g transform="translate(112 84)">
      <circle cx="0" cy="9" r="20" fill={LANTERN} opacity="0.35" />
      <path d="M-5 -2 Q0 -12 5 -2" fill="none" stroke={GOLD} strokeWidth="1.8" strokeLinecap="round" />
      <rect x="-6" y="-3" width="12" height="3" rx="1.5" fill={GOLD} />
      <rect x="-7" y="0" width="14" height="18" rx="5" fill={LANTERN} stroke={GOLD} strokeWidth="1.5" />
      <ellipse cx="0" cy="9" rx="2.4" ry="3.6" fill="#fff8e1" />
      <rect x="-6" y="18" width="12" height="3" rx="1.5" fill={GOLD} />
    </g>
  )
}

function ArmsBehind({ mood }: { mood: Mood }) {
  switch (mood) {
    case 'celebrating':
      return (
        <>
          <Arm cx={12} cy={62} angle={-28} />
          <Arm cx={108} cy={62} angle={28} />
        </>
      )
    case 'thinking':
      return (
        <>
          <Arm cx={15} cy={90} angle={25} />
          <Arm cx={106} cy={82} angle={-30} />
        </>
      )
    default:
      return (
        <>
          <Arm cx={15} cy={90} angle={25} />
          <Arm cx={105} cy={90} angle={-25} />
        </>
      )
  }
}

function Eyes({ mood }: { mood: Mood }) {
  if (mood === 'celebrating') {
    // Happy closed eyes.
    return (
      <g fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round">
        <path d="M40 67 Q46 58 52 67" />
        <path d="M68 67 Q74 58 80 67" />
      </g>
    )
  }
  const wide = mood === 'oops'
  const rx = wide ? 6.5 : 5.5
  const ry = wide ? 8.5 : 7
  // While thinking she looks up and to the side, toward the leaf she is checking.
  const look = mood === 'thinking' ? 'translate(3 -3)' : undefined
  return (
    <g transform={look}>
      <ellipse cx="46" cy="64" rx={rx} ry={ry} fill={INK} />
      <ellipse cx="74" cy="64" rx={rx} ry={ry} fill={INK} />
      <circle cx="48" cy="61" r={wide ? 2.3 : 1.8} fill="#ffffff" />
      <circle cx="76" cy="61" r={wide ? 2.3 : 1.8} fill="#ffffff" />
    </g>
  )
}

function Brows() {
  // Gentle worried eyebrows: the inner ends are raised.
  return (
    <g fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round">
      <path d="M37 55 L52 49" />
      <path d="M83 55 L68 49" />
    </g>
  )
}

function Mouth({ mood }: { mood: Mood }) {
  switch (mood) {
    case 'celebrating':
      return (
        <>
          <path d="M50 78 Q60 98 70 78 Z" fill={INK} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <path d="M55 90 Q60 95 65 90 Q60 86 55 90 Z" fill={LAVENDER} />
        </>
      )
    case 'thinking':
      // A small, curious smile (the curve dips in the middle), so she looks interested and not sad.
      return <path d="M55 84 Q60 87 65 84" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    case 'concerned':
      return <path d="M52 87 Q60 80 68 87" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    case 'oops':
      return <ellipse cx="60" cy="85" rx="4.5" ry="6" fill={INK} />
    default:
      return <path d="M51 80 Q60 91 69 80" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
  }
}

interface LeafyProps {
  mood: Mood
  className?: string
  /**
   * Hide Leafy from screen readers. Use this only where the screen already says the same thing in text
   * (for example while the lantern sweeps across the photo). Otherwise Leafy has a title in the current language.
   */
  decorative?: boolean
}

/**
 * Leafy: a small friendly ghost with a leaf on her head, drawn as one inline SVG (no image requests).
 * The mood explains the state of the app: happy (ready), thinking (scanning, holding a lantern),
 * celebrating (healthy plant), concerned (disease found), oops (retake or error).
 * She is soft and round in every mood, and never scary.
 */
export function Leafy({ mood, className, decorative = false }: LeafyProps) {
  const { t } = useI18n()
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const titleId = `leafy-title-${uid}`
  const bodyId = `leafy-body-${uid}`
  const classes = ['leafy', `leafy--${mood}`, className].filter(Boolean).join(' ')

  return (
    <svg
      className={classes}
      viewBox="-10 -22 140 162"
      focusable="false"
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-labelledby': titleId })}
    >
      {!decorative && <title id={titleId}>{t[LEAFY_TITLE_KEYS[mood]]}</title>}
      <defs>
        <linearGradient id={bodyId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#ece6fa" />
        </linearGradient>
      </defs>

      <ellipse cx="60" cy="133" rx="30" ry="4" fill={INK} opacity="0.08" />

      <ArmsBehind mood={mood} />
      {mood === 'thinking' && <Lantern />}

      {/* Body: round head and a wavy hem. */}
      <path
        d="M20 70 C20 34 38 14 60 14 C82 14 100 34 100 70 L100 108 Q90 128 80 108 Q70 128 60 108 Q50 128 40 108 Q30 128 20 108 Z"
        fill={`url(#${bodyId})`}
        stroke={LAVENDER}
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* The leaf on her head. It tilts with her mood. */}
      <g transform={`rotate(${LEAF_TILT[mood]} 60 16)`}>
        <path d="M60 16 C56 2 70 -6 88 -4 C90 10 76 20 60 16 Z" fill={LEAF} stroke={LEAF_DARK} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M62 14 Q74 6 84 -1" fill="none" stroke={SAGE} strokeWidth="1.5" strokeLinecap="round" />
      </g>

      <ellipse cx="35" cy="76" rx="7" ry="4.5" fill={LAVENDER} opacity={mood === 'oops' ? 0.85 : 0.55} />
      <ellipse cx="85" cy="76" rx="7" ry="4.5" fill={LAVENDER} opacity={mood === 'oops' ? 0.85 : 0.55} />

      <Eyes mood={mood} />
      {mood === 'concerned' && <Brows />}
      <Mouth mood={mood} />

      {mood === 'concerned' && (
        <>
          <Hand cx={50} cy={100} />
          <Hand cx={70} cy={100} />
        </>
      )}
      {mood === 'oops' && (
        <>
          <Hand cx={80} cy={92} />
          <path d="M98 38 Q104 48 98 54 Q92 48 98 38 Z" fill={DROP} stroke={LAVENDER} strokeWidth="1.5" strokeLinejoin="round" />
        </>
      )}
    </svg>
  )
}
