/** Shown while the photo is read and the model runs. */
export function LoadingScreen() {
  return (
    <main className="screen screen--center">
      <div className="spinner" aria-hidden="true" />
      <div role="status" aria-live="polite">
        <h1>Checking your leaf</h1>
        <p className="lead">Please wait. This can take a few seconds on an older phone.</p>
      </div>
    </main>
  )
}
