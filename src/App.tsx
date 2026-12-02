import './App.css'
import { DiagnosisScreen } from './ui/screens/DiagnosisScreen'
import { ErrorScreen } from './ui/screens/ErrorScreen'
import { HomeScreen } from './ui/screens/HomeScreen'
import { LoadingScreen } from './ui/screens/LoadingScreen'
import { RetakeScreen } from './ui/screens/RetakeScreen'
import { useScan } from './ui/useScan'

function App() {
  const { screen, predictorKind, startScan, backToHome } = useScan()
  const demoMode = predictorKind === 'mock'

  switch (screen.name) {
    case 'home':
      return <HomeScreen demoMode={demoMode} onPhoto={startScan} />
    case 'loading':
      return <LoadingScreen />
    case 'diagnosis':
      return <DiagnosisScreen prediction={screen.prediction} demoMode={demoMode} onScanAnother={backToHome} />
    case 'retake':
      return <RetakeScreen onRetake={backToHome} />
    case 'error':
      return <ErrorScreen kind={screen.kind} onBack={backToHome} />
  }
}

export default App
