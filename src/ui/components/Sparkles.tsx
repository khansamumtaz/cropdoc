function Sparkle({ index }: { index: number }) {
  return (
    <svg className={`sparkle sparkle--${index}`} viewBox="0 0 24 24" focusable="false">
      <path d="M12 1 C13 8 16 11 23 12 C16 13 13 16 12 23 C11 16 8 13 1 12 C8 11 11 8 12 1 Z" fill="#f6d58e" stroke="#c9a24b" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  )
}

/**
 * A few gentle sparkles around Leafy for a healthy plant. They are decoration on top of the text
 * label and the badge, so they are hidden from screen readers. They twinkle only when the user has not
 * asked for reduced motion, and are still otherwise.
 */
export function Sparkles() {
  return (
    <div className="sparkles" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((index) => (
        <Sparkle key={index} index={index} />
      ))}
    </div>
  )
}
