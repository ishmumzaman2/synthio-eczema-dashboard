/*
Note by Ishmum Zaman —
Modified routing to add /crm/:id so specific customers can be opened via URL, enabling deep links to the CRM detail view.
Why: Improves usability and aligns with sharing specific customer journeys during demos.
Purpose: Route changes allow CRM to auto-select a customer and preload their timeline when navigated directly.
*/

import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { SideBar } from './components/SideBar'
import { Dashboard } from './components/Dashboard'
import { CRM } from './components/CRM'

function App() {
  return (
    <Router>
      <main className='flex h-screen'>
        <div className='shrink-0 w-64 bg-white border-r border-gray-200 overflow-y-auto'>
          <SideBar/>
        </div>
        <div className='flex-1 bg-gray-100 overflow-hidden'>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/crm" element={<CRM />} />
            <Route path="/crm/:id" element={<CRM />} />
          </Routes>
        </div>
      </main>
    </Router>
  )
}

export default App
