interface WaxSealProps {
  /** The word on the seal, already translated, for example "INCURABLE". */
  text: string
}

/** Small icon on the seal: a leaf with a slash across it, drawn in the seal's text colour (bone). */
function RemovedLeafIcon() {
  return (
    <svg className="seal__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M5 19 C4 10 10 4 20 4 C20 14 14 20 5 19 Z" />
      <path d="M5 19 L13 11" />
      <path d="M3 3 L21 21" />
    </svg>
  )
}

/**
 * The wax seal of the Execution verdict: wax red with bone text, an icon and a word, so the meaning
 * never depends on colour or motion. The outer wrapper takes the shake, the seal itself takes the drop,
 * and the word takes the slam (see execution.css). Without animation it is simply there, complete.
 */
export function WaxSeal({ text }: WaxSealProps) {
  return (
    <div className="seal-slot">
      <div className="seal seal--incurable">
        <RemovedLeafIcon />
        <span className="seal__text">{text}</span>
      </div>
    </div>
  )
}
