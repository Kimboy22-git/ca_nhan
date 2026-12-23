import { useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import { NotFound } from '../ui/NotFound.tsx'
import { Shell } from '../ui/Shell.tsx'
import { LifeFormContext, type LifeForm } from './forms-context.ts'
import { LifeFormSheet } from './Forms.tsx'
import { Calendar, Goals, Habits, Notes, Overview } from './Pages.tsx'
import { Tasks } from './Tasks.tsx'

export default function LifeApp() {
  const [form, setForm] = useState<(LifeForm & { pick?: boolean }) | null>(null)
  return (
    <LifeFormContext value={setForm}>
      <Shell app="life" addLabel="Thêm nhanh" onAdd={() => setForm({ kind: 'task', pick: true })}>
        <Routes>
          <Route index element={<Overview />} />
          <Route path="tasks" element={<Tasks />} />
          <Route path="habits" element={<Habits />} />
          <Route path="goals" element={<Goals />} />
          <Route path="calendar" element={<Calendar />} />
          <Route path="notes" element={<Notes />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Shell>
      {form && <LifeFormSheet form={form} onClose={() => setForm(null)} />}
    </LifeFormContext>
  )
}
