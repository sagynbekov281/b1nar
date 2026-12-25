import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import Intro from './Intro'
import './index.css'
createRoot(document.getElementById('root')!).render(<React.StrictMode><><Intro /><App /></></React.StrictMode>)
