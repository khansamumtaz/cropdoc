import { useRef, type ChangeEvent } from 'react'
import { BigButton } from '../components/BigButton'
import { DemoNote } from '../components/DemoNote'

interface HomeScreenProps {
  /** True when the mock predictor is active. */
  demoMode: boolean
  onPhoto: (file: File) => void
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

/**
 * "Scan a Leaf": one big button for the camera and one for the gallery.
 * The camera button uses a file input with `capture`. The browser or phone handles the camera
 * permission and falls back to the file picker if there is no camera, so the gallery button always works.
 */
export function HomeScreen({ demoMode, onPhoto }: HomeScreenProps) {
  const cameraInput = useRef<HTMLInputElement>(null)
  const galleryInput = useRef<HTMLInputElement>(null)

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // lets the user pick the same photo again later
    if (file) onPhoto(file)
  }

  return (
    <main className="screen">
      <header>
        <h1>Scan a Leaf</h1>
        <p className="lead">Take a photo of one leaf, or choose a photo from your gallery.</p>
      </header>

      {demoMode && <DemoNote />}

      <div className="stack">
        <BigButton icon={<CameraIcon />} onClick={() => cameraInput.current?.click()}>
          Take a Photo
        </BigButton>
        <BigButton variant="secondary" icon={<GalleryIcon />} onClick={() => galleryInput.current?.click()}>
          Upload from Gallery
        </BigButton>
      </div>

      <input ref={cameraInput} type="file" accept="image/*" capture="environment" hidden onChange={handleChange} />
      <input ref={galleryInput} type="file" accept="image/*" hidden onChange={handleChange} />
    </main>
  )
}
