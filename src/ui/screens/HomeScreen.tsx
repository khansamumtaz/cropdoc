import { useRef, type ChangeEvent } from 'react'
import type { Mood } from '../../core/leafyMood'
import { useI18n } from '../../i18n/i18nContext'
import { BigButton } from '../components/BigButton'
import { DemoNote } from '../components/DemoNote'
import { Leafy } from '../components/Leafy'
import { Mist } from '../components/Mist'

interface HomeScreenProps {
  /** True when the mock predictor is active. */
  demoMode: boolean
  /** Leafy's mood, from `pickMood`. */
  mood: Mood
  onPhoto: (file: File) => void
  onOpenHistory: () => void
}

function CameraIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" focusable="false">
      <path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
      <circle cx="12" cy="13.5" r="3.5" />
    </svg>
  )
}

function GalleryIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" focusable="false">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="1.8" />
      <path d="M21 16l-5-5-8 9" />
    </svg>
  )
}

function HistoryIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" focusable="false">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  )
}

/**
 * "Scan a Leaf": one big button for the camera and one for the gallery.
 * The camera button uses a file input with `capture`. The browser or phone handles the camera
 * permission and falls back to the file picker if there is no camera, so the gallery button always works.
 *
 * The Haunted Field look here has a job: mist drifts behind the screen (the field is calm and ready),
 * Leafy floats above the title, and a warm lantern glow sits behind the primary button to show where to tap.
 */
export function HomeScreen({ demoMode, mood, onPhoto, onOpenHistory }: HomeScreenProps) {
  const { t } = useI18n()
  const cameraInput = useRef<HTMLInputElement>(null)
  const galleryInput = useRef<HTMLInputElement>(null)

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // lets the user pick the same photo again later
    if (file) onPhoto(file)
  }

  return (
    <main className="screen">
      <Mist density="light" />

      <header className="home-hero">
        <Leafy mood={mood} className="leafy--hero leafy--float" />
        <h1>{t.homeTitle}</h1>
        <p className="lead">{t.homeLead}</p>
      </header>

      {demoMode && <DemoNote />}

      <div className="stack">
        <div className="lantern-glow">
          <BigButton icon={<CameraIcon />} onClick={() => cameraInput.current?.click()}>
            {t.takePhoto}
          </BigButton>
        </div>
        <BigButton variant="secondary" icon={<GalleryIcon />} onClick={() => galleryInput.current?.click()}>
          {t.uploadGallery}
        </BigButton>
        <BigButton variant="quiet" icon={<HistoryIcon />} onClick={onOpenHistory}>
          {t.historyLink}
        </BigButton>
      </div>

      <input ref={cameraInput} type="file" accept="image/*" capture="environment" hidden onChange={handleChange} />
      <input ref={galleryInput} type="file" accept="image/*" hidden onChange={handleChange} />
    </main>
  )
}
