import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import DriftDots from '../components/DriftDots'
import FontPreview from '../components/FontPreview' // TEMPORARY font preview
import '../index.css'

/** Each page's HTML file loads one entry in src/pages, which mounts its tree here. */
export function mount(tree: ReactNode) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      {tree}
      <DriftDots />
      <FontPreview />
    </StrictMode>,
  )
}
