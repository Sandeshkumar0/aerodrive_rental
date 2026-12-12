import React from 'react'
import ReactDOM from 'react-dom/client'
import { IKContext } from 'imagekitio-react'
import App from './App.jsx'
import './index.css'
import '@fontsource/space-grotesk/latin-500.css'
import '@fontsource/space-grotesk/latin-600.css'
import '@fontsource-variable/inter/latin.css'
import '@fontsource/jetbrains-mono/latin-400.css'
import './styles/design-tokens.css'
import './site-theme.css'
import { ErrorBoundary } from './ErrorBoundary.jsx'

const imagekitUrlEndpoint = import.meta.env.VITE_IMAGEKIT_URL_ENDPOINT

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <IKContext urlEndpoint={imagekitUrlEndpoint}>
        <App />
      </IKContext>
    </ErrorBoundary>
  </React.StrictMode>,
)
