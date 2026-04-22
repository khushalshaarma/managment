import React, { useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Topbar from './components/Topbar'
import Toasts from './components/Toasts'
import Dashboard from './pages/Dashboard'
import FacultyPage from './pages/FacultyPage'
import SubjectsPage from './pages/SubjectsPage'
import TimetablePage from './pages/TimetablePage'
import AiChatPage from './pages/AiChatPage'
import { useStore } from './store/useStore'

export default function App(){
  const dark = useStore(s => s.dark)
  const fetchAll = useStore(s => s.fetchAll)

  useEffect(()=>{ fetchAll() }, [])

  useEffect(()=>{
    if(dark) document.documentElement.classList.add('dark')
    else document.documentElement.classList.remove('dark')
  }, [dark])

  return (
    <div className="min-h-screen flex">
      <Sidebar />
      <div className="flex-1 p-6">
        <Topbar onGenerate={async ()=>{ await useStore.getState().generateTimetable() }} />
        <div className="mt-6">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/faculty" element={<FacultyPage />} />
            <Route path="/subjects" element={<SubjectsPage />} />
            <Route path="/timetable" element={<TimetablePage />} />
            <Route path="/ai" element={<AiChatPage />} />
          </Routes>
        </div>
      </div>
    </div>
  )
}
