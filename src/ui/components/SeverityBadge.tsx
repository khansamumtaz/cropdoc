interface SeverityBadgeProps {
  severity: 'healthy' | 'disease'
  /** Visible text, already translated, for example "Healthy" or "Disease detected". */
  label: string
}

/**
 * Green (#3E8E5A) for healthy, amber (#E8A33D) for disease.
 * Colour is never the only signal: the badge also shows an icon and a text label.
 */
export function SeverityBadge({ severity, label }: SeverityBadgeProps) {
  return (
    <div className={`severity-badge severity-badge--${severity}`}>
      <svg className="severity-badge__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <circle cx="12" cy="12" r="12" fill="currentColor" />
        {severity === 'healthy' ? (
          <path d="M6.5 12.5l3.7 3.7L17.5 8.8" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <>
            <path d="M12 6.5v7" fill="none" stroke="#24332b" strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="12" cy="17.2" r="1.6" fill="#24332b" />
          </>
        )}
      </svg>
      <span>{label}</span>
    </div>
  )
}
