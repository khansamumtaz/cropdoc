interface TreatmentListProps {
  /** Heading, already translated, for example "Treatment Plan". */
  title: string
  /** Small ghost line under the heading, already translated, for example "How to lift the curse". */
  subtitle?: string
  /** Short steps, shown as a numbered list. */
  steps: readonly string[]
  /** "Ask a local agriculture officer..." line. Shown last, after all steps. Disease entries only. */
  officer?: string
}

/** Numbered treatment steps, with the "ask an officer before spraying" line always last. */
export function TreatmentList({ title, subtitle, steps, officer }: TreatmentListProps) {
  return (
    <section className="treatment-list card">
      <h2 className="treatment-list__title">{title}</h2>
      {subtitle !== undefined && <p className="ghost-line ghost-line--tight">{subtitle}</p>}
      <ol className="treatment-list__steps">
        {steps.map((step, index) => (
          <li key={index}>{step}</li>
        ))}
      </ol>
      {officer !== undefined && officer !== '' && <p className="treatment-list__officer">{officer}</p>}
    </section>
  )
}
