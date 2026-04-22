import React from 'react'
import { useStore } from '../store/useStore'

export default function Topbar({ onGenerate }:{ onGenerate?: ()=>void }){
  const dark = useStore(s => s.dark)
  const toggle = useStore(s => s.toggleDark)
  const loading = useStore(s => s.loading)

  return (
    <div className="flex items-center justify-between p-4">
      <div className="text-lg font-semibold">Dashboard</div>
      <div className="flex items-center gap-3">
        <button onClick={onGenerate} disabled={loading} className="px-3 py-2 bg-accent text-white rounded-md shadow hover:opacity-95">Generate Timetable</button>
        <button onClick={toggle} className="px-3 py-2 bg-white dark:bg-slate-800 rounded-md shadow">{dark? 'Light' : 'Dark'}</button>
      </div>
    </div>
  )
}
