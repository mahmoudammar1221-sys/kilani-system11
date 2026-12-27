import React, { useState } from 'react'
import { useGet } from '../lib/hooks.js'
import { egp, parseEgp } from '../lib/money.js'
import { Btn, Field } from '../ui.jsx'

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

// تجهيز عرض أسعار: اسم العميل بالكتابة، أسعار قابلة للتعديل، PDF و Word وواتساب وطباعة
export default function Quote() {
  const pr = useGet('/products'), [name, setName] = useState(''), [date, setDate] = useState(new Date().toLocaleDateString('en-CA'))
  const [sel, setSel] = useState({}) // {id: السعر المكتوب}
  const rows = (pr.data || []).filter((p) => sel[p.id] != null).map((p) => ({ name: p.name, c: parseEgp(sel[p.id]) }))
  const ok = name.trim() && rows.length && rows.every((r) => r.c > 0)
  const html = () => `<html dir="rtl"><head><meta charset="utf-8"><title>عرض أسعار</title><style>body{font-family:Arial;padding:24px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #333;padding:8px;text-align:right}</style></head><body><h2>عرض أسعار — الكيلاني للتوريدات</h2><p>العميل: ${esc(name)}<br>التاريخ: ${date}</p><table><tr><th>الصنف</th><th>سعر المفرد</th></tr>${rows.map((r) => `<tr><td>${esc(r.name)}</td><td>${egp(r.c)}</td></tr>`).join('')}</table></body></html>`
  const print = () => { const w = window.open('', '_blank'); if (!w) return alert('اسمح بالنوافذ المنبثقة'); w.document.write(html()); w.document.close(); w.focus(); w.print() }
  const word = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff', html()], { type: 'application/msword' })); a.download = `عرض-${name.trim()}.doc`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000) }
  const wa = () => window.open('https://wa.me/?text=' + encodeURIComponent(`عرض أسعار — ${name}\n${date}\n` + rows.map((r) => `• ${r.name}: ${egp(r.c)}`).join('\n')), '_blank')
  return (<div className="p-3 pb-24 space-y-2">
    <Field label="اسم العميل" value={name} onChange={(e) => setName(e.target.value)} />
    <Field label="التاريخ" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
    {(pr.data || []).map((p) => <div key={p.id} className="flex items-center gap-2 border-b border-line py-1">
      <label className="flex-1 flex items-center gap-2"><input type="checkbox" className="w-5 h-5" checked={sel[p.id] != null} onChange={(e) => setSel((s) => { const n = { ...s }; if (e.target.checked) n[p.id] = String(p.price_c / 100); else delete n[p.id]; return n })} />{p.name}</label>
      {sel[p.id] != null && <input inputMode="decimal" value={sel[p.id]} onChange={(e) => setSel({ ...sel, [p.id]: e.target.value })} className="w-24 rounded-xl bg-card2 border border-line px-2 py-1" />}</div>)}
    <div className="grid grid-cols-2 gap-2"><Btn disabled={!ok} onClick={print}>PDF / طباعة</Btn><Btn disabled={!ok} onClick={word}>Word</Btn><Btn disabled={!ok} kind="ok" onClick={wa}>واتساب</Btn></div>
  </div>)
}
