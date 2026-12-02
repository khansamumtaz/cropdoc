import { BigButton } from '../components/BigButton'

interface RetakeScreenProps {
  onRetake: () => void
}

/**
 * Shown when the model is not sure enough (confidence below 70%).
 * It takes no prediction, so it cannot show a crop, a disease or a treatment.
 */
export function RetakeScreen({ onRetake }: RetakeScreenProps) {
  return (
    <main className="screen">
      <header>
        <h1>Retake Photo</h1>
        <p className="lead">We are not sure about this leaf. Please take a new photo.</p>
      </header>

      <section className="card">
        <h2>Tips for a good photo</h2>
        <ul className="tips">
          <li>Use good light.</li>
          <li>Show one leaf only.</li>
          <li>Fill the frame with the leaf.</li>
        </ul>
      </section>

      <BigButton onClick={onRetake}>Retake Photo</BigButton>
    </main>
  )
}
