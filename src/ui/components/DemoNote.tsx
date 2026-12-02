/** Small note shown whenever the mock predictor is active, so sample results are never mistaken for real ones. */
export function DemoNote() {
  return (
    <p className="demo-note" role="note">
      <strong>Demo mode</strong>
      <span>Results are samples, not a real diagnosis.</span>
    </p>
  )
}
