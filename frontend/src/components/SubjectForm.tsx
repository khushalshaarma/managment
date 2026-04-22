import React, { useState } from 'react'
import { useStore } from '../store/useStore'

export default function SubjectForm(){
  const [name, setName] = useState('')
  const [hours, setHours] = useState(3)
  const add = useStore(s => s.addSubject)

  async function submit(e: React.FormEvent){
    e.preventDefault()
    if(!name) return
    await add({ name, hoursPerWeek: hours })
    setName('')
    setHours(3)
  }

  return (
    <form onSubmit={submit} className="p-4 card rounded-lg shadow">
      <h3 className="font-semibold mb-2">Add Subject</h3>
      <div className="grid grid-cols-2 gap-3">
        <input value={name} onChange={e=>setName(e.target.value)} placeholder="Name" className="p-2 border rounded" />
        <input type="number" value={hours} onChange={e=>setHours(Number(e.target.value))} className="p-2 border rounded" />
      </div>
      <div className="mt-3 text-right">
        <button className="px-3 py-2 bg-primary text-white rounded">Add</button>
      </div>
    </form>
  )
}
