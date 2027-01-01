import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles.css'
import './sync.css'
import './auth.css'
import './dashboard.css'
import './footer.css'

createRoot(document.getElementById('root')).render(
  <StrictMode><div className="site-frame"><App /><footer className="site-credit">Powered by <strong>META</strong></footer></div></StrictMode>,
)
