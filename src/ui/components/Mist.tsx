interface MistProps {
  /**
   * `light` drifts slowly behind the Home screen: the field is calm and ready.
   * `thick` fills the Retake screen: the mist is in the way, so take a clearer photo.
   * The meaning is also said in text on both screens.
   */
  density?: 'light' | 'thick'
}

/** Soft layers of mist behind a screen. Pure CSS, hidden from screen readers, and still when the user prefers less motion. */
export function Mist({ density = 'light' }: MistProps) {
  return (
    <div className={`mist mist--${density}`} aria-hidden="true">
      <span className="mist__layer mist__layer--a" />
      <span className="mist__layer mist__layer--b" />
      <span className="mist__layer mist__layer--c" />
    </div>
  )
}
