/** How Doctor Blight looks. Only `sentencing` (the Execution verdict) is drawn so far. */
export type DoctorMood = 'sentencing'

// Palette (see .kiro/steering/product.md and specs.md). Red only appears in the two lenses.
const PLUM = '#4a3f73'
const LAVENDER = '#b9a7e8'
const MOON = '#f8f4e3'
const BONE = '#ede6d6'
const GLASS = '#2a2420'
const BRASS = '#c9a24b'
const HERB = '#3e8e5a'
const LENS_AMBER = '#e8a33d'
const LENS_RED = '#ff6b5e'

function Lens({ side, cx }: { side: 'left' | 'right'; cx: number }) {
  return (
    <g className={`lens lens-${side}`}>
      <circle className="lens-base" cx={cx} cy="64" r="10.5" fill={GLASS} stroke={BRASS} strokeWidth="3" />
      {/* Two glow layers are stacked. The colour change is a cross-fade of their opacity (never an animated fill). */}
      <circle className="glow glow-amber" cx={cx} cy="64" r="8" fill={LENS_AMBER} />
      <circle className="glow glow-red" cx={cx} cy="64" r="8" fill={LENS_RED} />
      <ellipse className="pupil-slit" cx={cx} cy="64" rx="1.5" ry="6.5" fill={GLASS} />
    </g>
  )
}

interface DoctorBlightProps {
  mood?: DoctorMood
  className?: string
}

/**
 * Doctor Blight, the plague doctor for plant plagues: a bird-beak mask with a herb leaf tucked in the beak,
 * two round lenses, a wide-brim hat and a hooded cloak. One inline SVG, no image requests.
 *
 * He is decoration: the heading, the second line and the seal already say everything in text,
 * so he is hidden from screen readers. The lens colour is set by `data-mood` in CSS (execution.css):
 * `sentencing` has red lenses. Plants and a mask only: nothing gory.
 */
export function DoctorBlight({ mood = 'sentencing', className }: DoctorBlightProps) {
  const classes = ['doctor', className].filter(Boolean).join(' ')
  return (
    <svg className={classes} data-mood={mood} viewBox="0 0 120 150" focusable="false" aria-hidden="true">
      <g className="cloak">
        <path d="M12 150 C12 110 34 90 60 90 C86 90 108 110 108 150 Z" fill={PLUM} stroke={LAVENDER} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M44 96 Q60 108 76 96" fill="none" stroke={LAVENDER} strokeWidth="3" strokeLinecap="round" />
      </g>

      <g className="mask">
        <ellipse cx="60" cy="66" rx="29" ry="27" fill={MOON} stroke={PLUM} strokeWidth="3" />
        {/* The beak, with a herb leaf tucked in it. */}
        <path className="beak" d="M52 76 C50 94 54 110 60 124 C66 110 70 94 68 76 Z" fill={BONE} stroke={PLUM} strokeWidth="2.5" strokeLinejoin="round" />
        <path className="beak-leaf" d="M60 98 C70 92 80 96 86 106 C74 110 65 106 60 98 Z" fill={HERB} stroke={PLUM} strokeWidth="1.5" strokeLinejoin="round" />
        <Lens side="left" cx={46} />
        <Lens side="right" cx={74} />
        <path d="M33 50 L53 55" fill="none" stroke={PLUM} strokeWidth="3.5" strokeLinecap="round" />
        <path d="M87 50 L67 55" fill="none" stroke={PLUM} strokeWidth="3.5" strokeLinecap="round" />
      </g>

      <g className="hat">
        <ellipse cx="60" cy="40" rx="46" ry="8.5" fill={PLUM} stroke={LAVENDER} strokeWidth="2" />
        <path d="M33 40 C33 14 46 4 60 4 C74 4 87 14 87 40 Z" fill={PLUM} stroke={LAVENDER} strokeWidth="2" strokeLinejoin="round" />
        <rect x="33" y="29" width="54" height="8" fill={LAVENDER} />
        <path d="M80 30 C84 20 94 18 100 22 C96 32 86 34 80 30 Z" fill={HERB} stroke={PLUM} strokeWidth="1.5" strokeLinejoin="round" />
      </g>
    </svg>
  )
}
