import React, { useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import { todayStr } from '../lib/hooks.js'
import { egp } from '../lib/money.js'
import { Card } from '../ui.jsx'

// اليومية: فلتر يوم/شهر/سنة، كروت ملخصة، وأحوال كل يوم (الشغل العادي)
export default function DayBook() {
  const [len, setLen] = useState(7), [date, setDate] = useState(todayStr()), [d, setD] = useState(null), [open, setOpen] = useState(null)
  const year = date.slice(0, 4), month = date.slice(0, 7)
  useEffect(() => {
    let off = false; setD(null)
    const months = len === 4 ? Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`) : [month]
    Promise.all([api('/invoices?limit=1000'), ...months.map((m) => api(`/expenses?month=${m}&scope=regular`))])
      .then(([inv, ...ex]) => { if (!off) setD({ inv: inv.filter((i) => i.kind !== 'special'), ex: ex.flat(), cut: inv.length === 1000 }) })
      .catch((e) => { if (!off) setD({ err: e.message }) })
    return () => { off = true }
  }, [len, month, year])
  const key = date.slice(0, len), inv = (d?.inv || []).filter((i) => i.day?.startsWith(key)), ex = (d?.ex || []).filter((e) => e.day?.startsWith(key))
  const tot = (a, f) => a.reduce((n, x) => n + (f(x) || 0), 0)
  const stats = (i, e) => <div className="grid grid-cols-2 gap-2 text-center">{[['المبيعات', tot(i, (x) => x.due_c)], ['التحصيل', tot(i, (x) => x.paid_c)], ['الأجل', tot(i, (x) => x.unpaid_c ?? Math.max(x.due_c - x.paid_c, 0))], ['المصروفات', tot(e, (x) => x.amount_c)]]
    .map(([t, v]) => <div key={t} className="rounded-xl bg-card2 p-2"><div className="text-xs text-mute">{t}</div><b>{egp(v)}</b></div>)}</div>
  const days = [...new Set([...inv, ...ex].map((x) => x.day))].sort().reverse()
  return (<div className="space-y-2">
    <div className="flex gap-2"><select value={len} onChange={(e) => setLen(+e.target.value)} className="rounded-xl bg-card2 border border-line px-3 py-2"><option value={10}>يوم</option><option value={7}>شهر</option><option value={4}>سنة</option></select>
      <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="rounded-xl bg-card2 border border-line px-3 py-2" /></div>
    {!d && <p className="text-mute">بحمّل...</p>}
    {d?.err && <p className="text-bad">{d.err}</p>}
    {d?.cut && <p className="text-warn text-sm">المبيعات من آخر 1000 فاتورة بس.</p>}
    {d && !d.err && stats(inv, ex)}
    {days.map((day) => <Card key={day} className="p-2 space-y-2"><button className="w-full text-right font-bold" onClick={() => setOpen(open === day ? null : day)}>📒 {day}</button>
      {open === day && <>{stats(inv.filter((x) => x.day === day), ex.filter((x) => x.day === day))}
        {ex.filter((x) => x.day === day).map((x, n) => <div key={n} className="flex justify-between text-sm"><span>{x.category} {x.note || ''}</span><b>{egp(x.amount_c)}</b></div>)}</>}</Card>)}
  </div>)
}
