import { useState } from 'react'
import { formatPercent } from '../../core/format'
import type { HistoryEntry } from '../../core/types'
import { useI18n } from '../../i18n/i18nContext'
import { BigButton } from '../components/BigButton'

interface HistoryScreenProps {
  /** At most 20 saved diagnoses, newest first. */
  entries: readonly HistoryEntry[]
  onOpen: (entry: HistoryEntry) => void
  onClear: () => void
  onBack: () => void
}

/** The arrow points the way "forward" reads, so it is mirrored in right-to-left (see .icon-directional). */
function Chevron() {
  return (
    <svg className="icon-directional" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M9 5l7 7-7 7" />
    </svg>
  )
}

/** The last 20 scans with a small photo, the result and the date. Tap one to see it again. */
export function HistoryScreen({ entries, onOpen, onClear, onBack }: HistoryScreenProps) {
  const { t, names, date } = useI18n()
  const [confirming, setConfirming] = useState(false)

  return (
    <main className="screen">
      <header>
        <h1>{t.historyTitle}</h1>
        <p className="ghost-line">{t.ghostPastHauntings}</p>
        <p className="lead">{t.historyLead}</p>
      </header>

      {entries.length === 0 ? (
        <p className="card">{t.historyEmpty}</p>
      ) : (
        <ul className="history-list">
          {entries.map((entry) => {
            const { crop, disease } = names(entry.label)
            return (
              <li key={entry.id}>
                <button type="button" className="history-item" onClick={() => onOpen(entry)}>
                  <img className="history-item__thumb" src={entry.thumb} alt="" width="56" height="56" />
                  <span className="history-item__text">
                    <span className="history-item__title">
                      {crop}: {disease}
                    </span>
                    <span className="history-item__meta">
                      <span>{date(entry.at)}</span>
                      <span>{formatPercent(entry.confidence)}</span>
                    </span>
                  </span>
                  <Chevron />
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {entries.length > 0 &&
        (confirming ? (
          <section className="card confirm" role="alertdialog" aria-labelledby="clear-question">
            <p id="clear-question" className="confirm__question">
              {t.historyClearAsk}
            </p>
            <div className="stack">
              <BigButton onClick={() => setConfirming(false)}>{t.historyClearNo}</BigButton>
              <BigButton
                variant="secondary"
                onClick={() => {
                  setConfirming(false)
                  onClear()
                }}
              >
                {t.historyClearYes}
              </BigButton>
            </div>
          </section>
        ) : (
          <BigButton variant="secondary" onClick={() => setConfirming(true)}>
            {t.historyClear}
          </BigButton>
        ))}

      <BigButton variant="quiet" onClick={onBack}>
        {t.back}
      </BigButton>
    </main>
  )
}
