import React, { useEffect } from 'react'
import TimetableGrid from '../components/TimetableGrid'
import { useStore } from '../store/useStore'

export default function TimetablePage(){
  const timetable = useStore(s => s.timetable)
  const fetchAll = useStore(s => s.fetchAll)
  const generate = useStore(s => s.generateTimetable)

  useEffect(()=>{ fetchAll() }, [])

  return (
    <div className="space-y-4">
      <div className="flex justify-between">
        <h2 className="text-xl font-semibold">Timetable</h2>
        <div>
          <button onClick={generate} className="px-3 py-2 bg-primary text-white rounded">Generate Timetable</button>
        </div>
      </div>
      <div className="card p-4 rounded shadow">
        <TimetableGrid entries={timetable} />
      </div>
    </div>
  )
}
