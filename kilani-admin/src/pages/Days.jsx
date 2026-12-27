import React, { useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import { egp } from '../lib/money.js'

const KIND = { sale: 'مباع', gift: 'هدية', return_deduct: 'مرتجع خصم', return_replace: 'استبدال' }
const sum = (a, f) => a.reduce((n, x) => n + (f(x) || 0), 0)
const due = (i) => i.due_c, paid = (i) => i.paid_c, rest = (i) => i.unpaid_c ?? Math.max(i.due_c - i.paid_c, 0)
const Cards = ({ a }) => <div className="grid grid-cols-3 gap-2 text-center">{[['المبيعات', due, 'text-brand'], ['التحصيل', paid, 'text-ok'], ['الأجل', rest, 'text-bad']].map(([t, f, c]) =>
  <div key={t} className={`rounded-2xl border border-line bg-card p-2 ${c}`}><div className="text-xs">{t}</div><b>{egp(sum(a, f))}</b></div>)}</div>

export default function Days() {
  const [list, setList] = useState([]), [open, setOpen] = useState(null), [full, setFull] = useState(null), [err, setErr] = useState(''), [reps, setReps] = useState([]), [rid, setRid] = useState(''), [ok, setOk] = useState([])
  useEffect(() => { api('/day-confirms').then(setOk).catch(() => {}) }, [])
  useEffect(() => { api('/reps').then(setReps).catch(() => {}) }, [])
  useEffect(() => { setOpen(null); setFull(null); setList([]); api('/invoices?limit=1000' + (rid ? '&rep_id=' + rid : '')).then(setList).catch((e) => setErr(e.message)) }, [rid])
  const days = [...new Set(list.map((i) => i.day))].sort().reverse()
  const show = async (day) => {
    if (open === day) return setOpen(null)
    setOpen(day); setFull(null)
    try { setFull({ day, rows: await Promise.all(list.filter((i) => i.day === day).map((i) => api('/invoices/' + i.id))) }) } catch (e) { setErr(e.message) }
  }
  const items = {}
  for (const d of full?.rows || []) for (const l of d.lines) { const k = `${l.name} — ${KIND[l.kind]}`; items[k] = (items[k] || 0) + l.qty }
  return (<div className="p-3 space-y-2">
    <select value={rid} onChange={(e) => setRid(e.target.value)} className="w-full rounded-xl bg-card2 border border-line px-3 py-2"><option value="">كل المناديب</option>{reps.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
    <Cards a={list} />
    {err && <p className="text-bad">{err}</p>}
    {days.map((day) => { const a = list.filter((i) => i.day === day); return (<div key={day} className="rounded-2xl border border-line bg-card p-2 space-y-2">
      <button className="w-full text-right font-bold" onClick={() => show(day)}>{new Date(day).toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' })} ({a.length} فاتورة)</button>
      <Cards a={a} />
      {ok.includes(day) ? <p className="text-ok font-bold">✅ تقفيل اليوم متأكد</p> : !rid && <button className="w-full py-2 rounded-xl border border-ok text-ok font-bold" onClick={async () => { if (!confirm('راجعت مع كل المناديب وكله مطابق؟')) return; try { await api('/day-confirms/' + day, { method: 'PUT' }); setOk((x) => [...x, day]) } catch (e) { setErr(e.message) } }}>تأكيد تقفيل اليوم</button>}
      {open === day && (full?.day !== day ? <p className="text-mute">بحمّل...</p> : <div className="text-sm">
        {full.rows.map((d, n) => <div key={n} className="flex justify-between border-b border-line py-1"><span>{d.customer}</span><span>{egp(d.totals.new_invoice_c)} / محصل {egp(d.totals.paid_c)}</span></div>)}
        {Object.entries(items).map(([k, q]) => <div key={k} className="flex justify-between py-1"><span>{k}</span><b>{q}</b></div>)}</div>)}
    </div>) })}
  </div>)
}
