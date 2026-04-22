import React from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../store/useStore'

export default function Dashboard(){
  const faculties = useStore(s => s.faculties)
  const subjects = useStore(s => s.subjects)

  return (
    <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4 rounded shadow"> <div className="text-sm text-gray-500">Faculties</div><div className="text-2xl font-bold">{faculties.length}</div></div>
        <div className="card p-4 rounded shadow"> <div className="text-sm text-gray-500">Subjects</div><div className="text-2xl font-bold">{subjects.length}</div></div>
        <div className="card p-4 rounded shadow"> <div className="text-sm text-gray-500">Slots</div><div className="text-2xl font-bold">6/day</div></div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="card p-4 rounded shadow">Quick actions</div>
        <div className="card p-4 rounded shadow">Recent changes</div>
      </div>
    </motion.div>
  )
}
