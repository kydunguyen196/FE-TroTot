import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { preloadGoogleMaps } from './utils/googleMapsLoader.js'

// Preload Google Maps script ngay khi app khởi động
preloadGoogleMaps();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
