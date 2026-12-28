import Notifier from './Notifier'
import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import Intro from './Intro'
import './index.css'
import { isLight, setLight } from './theme'
setLight(isLight())
createRoot(document.getElementById('root')!).render(<React.StrictMode><><Intro /><App /><Notifier /></></React.StrictMode>)
