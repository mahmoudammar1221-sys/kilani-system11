import React, { useState } from 'react'
import { useGet, todayStr } from '../lib/hooks.js'
import { egp } from '../lib/money.js'
import { Table } from '../ui.jsx'

// تقرير العملاء: باليوم أو الشهر أو السنة
export default function Report() {
  const inv = useGet('/invoices', { limit: 1000 }), cu = useGet('/customers')
  const [len, setLen] = useState(10), [day, setDay] = useState(todayStr())
  const by = {}
  for (const i of inv.data || []) {
    if (!String(i.day).startsWith(day.slice(0, len))) continue
    const c = (by[i.customer_id] ||= { s: 0, p: 0, r: 0 })
    c.s += i.due_c; c.p += i.paid_c; c.r += i.unpaid_c ?? Math.max(i.due_c - i.paid_c, 0)
  }
  const name = (id) => cu.data?.find((c) => String(c.id) === id)?.name || 'عميل ' + id
  return (<div className="p-3 pb-24 space-y-2">
    <div className="flex gap-2"><select value={len} onChange={(e) => setLen(+e.target.value)} className="rounded-xl bg-card2 border border-line px-3 py-2"><option value={10}>يوم</option><option value={7}>شهر</option><option value={4}>سنة</option></select>
      <input type="date" value={day} onChange={(e) => setDay(e.target.value)} className="rounded-xl bg-card2 border border-line px-3 py-2" /></div>
    {inv.err && <p className="text-bad">{inv.err}</p>}
    {inv.data?.length === 1000 && <p className="text-warn text-sm">التقرير من آخر 1000 فاتورة بس.</p>}
    <Table head={['المحل', 'المبيعات', 'التحصيل', 'الأجل']} rows={Object.entries(by).map(([id, c]) => [name(id), egp(c.s), egp(c.p), egp(c.r)])} />
  </div>)
}
