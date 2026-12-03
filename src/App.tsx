import './App.css'
import './haunted.css'
import './execution.css'
import { decide } from './core/confidence'
import { pickMood } from './core/leafyMood'
import { useI18n } from './i18n/i18nContext'
import { LanguageSwitch } from './ui/components/LanguageSwitch'
import { DiagnosisScreen } from './ui/screens/DiagnosisScreen'
import { ErrorScreen } from './ui/screens/ErrorScreen'
import { ExecutionScreen } from './ui/screens/ExecutionScreen'
import { HistoryScreen } from './ui/screens/HistoryScreen'
import { HomeScreen } from './ui/screens/HomeScreen'
import { LoadingScreen } from './ui/screens/LoadingScreen'
import { RetakeScreen } from './ui/screens/RetakeScreen'
import { useHistory } from './ui/useHistory'
import { useScan } from './ui/useScan'

function App() {
  const { t } = useI18n()
  const history = useHistory()
  const { screen, predictorKind, previewUrl, startScan, backToHome, openHistory, openEntry, closeEntry } = useScan({
    onDiagnosis: history.add,
  })
  const demoMode = predictorKind === 'mock'
  // Leafy's mood always comes from the pure pickMood function, so it matches the screen and the result.
  const mood = pickMood(screen)

  return (
    <>
      {/* The language switch is outside the screens, so it is on every screen. */}
      <header className="app-bar">
        <LanguageSwitch />
      </header>
      {renderScreen()}
    </>
  )

  function renderScreen() {
    switch (screen.name) {
      case 'home':
        return <HomeScreen demoMode={demoMode} mood={mood} onPhoto={startScan} onOpenHistory={openHistory} />
      case 'loading':
        return <LoadingScreen mood={mood} previewUrl={previewUrl} />
      case 'diagnosis':
        return (
          <DiagnosisScreen
            prediction={screen.prediction}
            mood={mood}
            confirmWithOfficer={screen.confirmWithOfficer}
            demoMode={demoMode}
            action={{ label: t.scanAnother, onClick: backToHome }}
          />
        )
      case 'execution':
        return (
          <ExecutionScreen
            prediction={screen.prediction}
            mood={mood}
            demoMode={demoMode}
            action={{ label: t.scanAnother, onClick: backToHome }}
          />
        )
      case 'retake':
        return <RetakeScreen mood={mood} onRetake={backToHome} />
      case 'error':
        return <ErrorScreen kind={screen.kind} mood={mood} onBack={backToHome} />
      case 'history':
        return <HistoryScreen entries={history.entries} onOpen={openEntry} onClear={history.clear} onBack={backToHome} />
      case 'saved': {
        // The verdict is a pure function of the saved label and confidence, so a saved scan shows the same screen again.
        const prediction = { label: screen.entry.label, confidence: screen.entry.confidence }
        const verdict = decide(prediction)
        const saved = { at: screen.entry.at, thumb: screen.entry.thumb }
        const action = { label: t.back, onClick: closeEntry }
        if (verdict.kind === 'retake') {
          // Cannot happen: stored entries below 70% are dropped when they are read. If it did, no label is shown.
          return <RetakeScreen mood="oops" onRetake={backToHome} />
        }
        return verdict.kind === 'execution' ? (
          <ExecutionScreen prediction={prediction} mood={mood} demoMode={false} saved={saved} action={action} />
        ) : (
          <DiagnosisScreen
            prediction={prediction}
            mood={mood}
            confirmWithOfficer={verdict.confirmWithOfficer}
            demoMode={false}
            saved={saved}
            action={action}
          />
        )
      }
    }
  }
}

export default App
