import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/dm-sans'
import './styles/tokens.css'
import './styles/global.css'
import './styles/landing.css'
import './styles/recap.css'
import './styles/mascot.css'
import './styles/studio.css'
import './styles/cards.css'
import './styles/private.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'

createRoot(document.getElementById('root')!).render(<App />)
