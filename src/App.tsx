import './App.css'
import { useI18n } from './i18n/i18nContext'
import { LanguageSwitch } from './ui/components/LanguageSwitch'
import { DiagnosisScreen } from './ui/screens/DiagnosisScreen'
import { ErrorScreen } from './ui/screens/ErrorScreen'
import { HistoryScreen } from './ui/screens/HistoryScreen'
import { HomeScreen } from './ui/screens/HomeScreen'
import { LoadingScreen } from './ui/screens/LoadingScreen'
import { RetakeScreen } from './ui/screens/RetakeScreen'
import { useHistory } from './ui/useHistory'
import { useScan } from './ui/useScan'

function App() {
  const { t } = useI18n()
  const history = useHistory()
  const { screen, predictorKind, startScan, backToHome, openHistory, openEntry, closeEntry } = useScan({
    onDiagnosis: history.add,
  })
  const demoMode = predictorKind === 'mock'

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
        return <HomeScreen demoMode={demoMode} onPhoto={startScan} onOpenHistory={openHistory} />
      case 'loading':
        return <LoadingScreen />
      case 'diagnosis':
        return (
          <DiagnosisScreen
            prediction={screen.prediction}
            demoMode={demoMode}
            action={{ label: t.scanAnother, onClick: backToHome }}
          />
        )
      case 'retake':
        return <RetakeScreen onRetake={backToHome} />
      case 'error':
        return <ErrorScreen kind={screen.kind} onBack={backToHome} />
      case 'history':
        return <HistoryScreen entries={history.entries} onOpen={openEntry} onClear={history.clear} onBack={backToHome} />
      case 'saved':
        return (
          <DiagnosisScreen
            prediction={{ label: screen.entry.label, confidence: screen.entry.confidence }}
            demoMode={false}
            saved={{ at: screen.entry.at, thumb: screen.entry.thumb }}
            action={{ label: t.back, onClick: closeEntry }}
          />
        )
    }
  }
}

export default App
