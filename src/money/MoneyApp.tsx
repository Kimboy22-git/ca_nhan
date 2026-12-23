import { useEffect, useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import { useToday } from '../lib/hooks.ts'
import { useFeedback } from '../ui/feedback-context.ts'
import { NotFound } from '../ui/NotFound.tsx'
import { Shell } from '../ui/Shell.tsx'
import { syncRecurring } from './actions.ts'
import { TxFormContext, type TxFormState } from './form-context.ts'
import { Budgets } from './Budgets.tsx'
import { Overview } from './Overview.tsx'
import { Reports } from './Reports.tsx'
import { Tools } from './Tools.tsx'
import { Transactions } from './Transactions.tsx'
import { TxSheet } from './TxForm.tsx'
import { Wallets } from './Wallets.tsx'

export default function MoneyApp() {
  const [form, setForm] = useState<TxFormState | null>(null)
  const { toast } = useFeedback()
  const now = useToday()
  useEffect(() => {
    const n = syncRecurring()
    if (n) toast(`Đã ghi ${n} giao dịch định kỳ đến hạn`)
  }, [now, toast])
  return (
    <TxFormContext value={setForm}>
      <Shell app="money" addLabel="Thêm giao dịch" onAdd={() => setForm({})}>
        <Routes>
          <Route index element={<Overview />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="budgets" element={<Budgets />} />
          <Route path="reports" element={<Reports />} />
          <Route path="tools" element={<Tools />} />
          <Route path="wallets" element={<Wallets />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Shell>
      {form && <TxSheet form={form} onClose={() => setForm(null)} />}
    </TxFormContext>
  )
}
