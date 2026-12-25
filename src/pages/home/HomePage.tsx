import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { Cinematic } from '../../components/home/Cinematic'

/** The landing page is only the film: loading screen, throne, trophy, then the logo and two buttons. */
export default function HomePage() {
  useDocumentMeta('')
  return <Cinematic />
}
