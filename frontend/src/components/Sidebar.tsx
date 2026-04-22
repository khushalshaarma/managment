import React from 'react'
import { NavLink } from 'react-router-dom'

const links = [
  { to: '/', label: 'Dashboard' },
  { to: '/faculty', label: 'Faculty' },
  { to: '/subjects', label: 'Subjects' },
  { to: '/timetable', label: 'Timetable' },
  { to: '/ai', label: 'AI Assistant' }
]

export default function Sidebar(){
  return (
    <aside className="w-60 p-4 h-screen sticky top-0">
      <div className="mb-6">
        <div className="text-2xl font-bold">Prasana</div>
        <div className="text-sm text-gray-500">Faculty Timetable</div>
      </div>
      <nav className="space-y-2">
        {links.map(l => (
          <NavLink key={l.to} to={l.to} end className={({isActive}) => `block px-3 py-2 rounded-lg ${isActive? 'bg-primary text-white' : 'text-gray-700 hover:bg-gray-100'}`}>
            {l.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
