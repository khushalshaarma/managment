import React, { useState } from 'react'
import { useStore } from '../store/useStore'

export default function FacultyForm(){
  const [name, setName] = useState('')
  const [maxHours, setMaxHours] = useState(20)
  const [selected, setSelected] = useState<string[]>([])
  const addFaculty = useStore(s => s.addFaculty)
  const subjects = useStore(s => s.subjects)

  function toggleSubject(id: string){
    setSelected(prev => prev.includes(id) ? prev.filter(x=>x!==id) : [...prev, id])
  }

  async function submit(e: React.FormEvent){
    e.preventDefault()
    if(!name) return
    await addFaculty({ name, maxHours, subjects: selected })
    setName('')
    setMaxHours(20)
    setSelected([])
  }

  return (
    <form onSubmit={submit} className="p-4 card rounded-lg shadow">
      <h3 className="font-semibold mb-2">Add Faculty</h3>
      <div className="grid grid-cols-2 gap-3">
        <input value={name} onChange={e=>setName(e.target.value)} placeholder="Name" className="p-2 border rounded" />
        <input type="number" value={maxHours} onChange={e=>setMaxHours(Number(e.target.value))} className="p-2 border rounded" />
      </div>

      <div className="mt-3">
        <div className="text-sm text-gray-600 mb-1">Assign Subjects</div>
        <div className="grid grid-cols-2 gap-2 max-h-40 overflow-auto p-2 border rounded">
          {subjects.length === 0 ? (
            <div className="text-sm text-gray-500">No subjects available</div>
          ) : (
            subjects.map(s => (
              <label key={s._id} className="inline-flex items-center gap-2">
                <input type="checkbox" value={s._id} checked={selected.includes(s._id)} onChange={()=>toggleSubject(s._id)} />
                <span className="text-sm">{s.name}</span>
              </label>
            ))
          )}
        </div>
      </div>

      <div className="mt-3 text-right">
        <button className="px-3 py-2 bg-primary text-white rounded">Add</button>
      </div>
    </form>
  )
}
