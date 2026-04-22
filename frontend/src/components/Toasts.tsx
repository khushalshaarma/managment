import React from 'react'
import { useStore } from '../store/useStore'
import { motion } from 'framer-motion'

export default function Toasts(){
  const toasts = useStore(s => s.toasts)

  return (
    <div className="fixed right-4 bottom-4 z-50 space-y-2">
      {toasts.map(t => (
        <motion.div key={t.id} initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }} className={`p-3 rounded shadow-md ${t.type==='error'? 'bg-red-500 text-white' : t.type==='success'? 'bg-green-500 text-white' : 'bg-gray-800 text-white'}`}>
          {t.text}
        </motion.div>
      ))}
    </div>
  )
}
