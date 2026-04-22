import React from 'react'
import { TimetableEntry } from '../types'
import { motion } from 'framer-motion'

const DEFAULT_DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
const DEFAULT_TIMES = ['09:00','10:00','11:00','12:00','14:00','15:00']

function colorForSubject(name: string){
  const colors = ['bg-red-300','bg-green-300','bg-blue-300','bg-yellow-300','bg-purple-300','bg-pink-300','bg-indigo-300']
  let h = 0; for(const c of name) h = (h*31 + c.charCodeAt(0))%colors.length
  return colors[h]
}

export default function TimetableGrid({ entries }: { entries: TimetableEntry[] }){
  // build dynamic days/times from defaults + actual entries to avoid crashes
  const days: string[] = [...DEFAULT_DAYS]
  const times: string[] = [...DEFAULT_TIMES]

  for (const e of entries) {
    if (e.day && !days.includes(e.day)) days.push(e.day)
    if (e.time && !times.includes(e.time)) times.push(e.time)
  }

  // sort times numerically (HH:MM) to ensure correct ordering if extras were added
  function timeToMinutes(t: string){ const [hh,mm] = (t||'0:0').split(':').map(x=>parseInt(x,10)); return (isNaN(hh)?0:hh)*60 + (isNaN(mm)?0:mm) }
  times.sort((a,b) => timeToMinutes(a) - timeToMinutes(b))

  const map: Record<string, Record<string, TimetableEntry | null>> = {}
  for(const d of days){ map[d] = {} as any; for(const t of times) map[d][t] = null }
  for(const e of entries){
    const day = e.day || ''
    const time = e.time || ''
    if (!map[day]) map[day] = {}
    if (!map[day][time]) map[day][time] = e
    else map[day][time] = e
  }

  return (
    <div className="overflow-auto">
      <table className="min-w-full table-fixed">
        <thead>
          <tr>
            <th className="w-28 p-2"></th>
            {days.map(d=> <th key={d} className="p-2 text-left">{d}</th>)}
          </tr>
        </thead>
        <tbody>
          {times.map(t => (
            <tr key={t} className="align-top">
              <td className="p-2 font-medium">{t}</td>
              {days.map(d => {
                const e = map[d]?.[t]
                return (
                  <td key={d+t} className="p-2">
                    {e ? (
                      <motion.div initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }} className={`p-3 rounded-lg shadow ${colorForSubject(((e.subject as any)?.name) || String(e.subject))}`}>
                        <div className="font-semibold">{((e.subject as any)?.name) || String(e.subject)}</div>
                        <div className="text-sm">{((e.faculty as any)?.name) || String(e.faculty)}</div>
                      </motion.div>
                    ) : (
                      <div className="text-sm text-gray-400">-</div>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
