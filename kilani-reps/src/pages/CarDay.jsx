import React, { useEffect, useState } from 'react'
import { useApp } from '../store.jsx'
import { api } from '../lib/api.js'

// شرايط تقفيل اليوم: المستلم والمباع والباقي لكل صنف
export default function CarDay() {
  const { products, stock } = useApp(), [d, setD] = useState(null)
  useEffect(() => {
    const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })
    ;(async () => {
      const got = (await api('/receipts?day=' + day))[day] || {}, sold = {}
      for (const i of await api('/invoices?day=' + day)) for (const l of (await api('/invoices/' + i.id)).lines) if (l.kind === 'sale') sold[l.product_id] = (sold[l.product_id] || 0) + l.qty
      setD({ got, sold })
    })().catch(() => setD({ got: {}, sold: {}, err: true }))
  }, [])
  if (!d) return <p className="p-3 text-mute">بحمّل...</p>
  if (d.err) return <p className="p-3 text-bad">ماقدرتش أجيب حركة اليوم، اتأكد من النت.</p>
  return (<div className="p-3 space-y-2">{products.filter((p) => d.got[p.id] || d.sold[p.id] || stock?.[p.id] > 0).map((p) =>
    <div key={p.id} className="rounded-xl border border-line bg-card p-2 text-sm"><b>{p.name}</b><div className="flex justify-between text-mute"><span>استلم النهارده {d.got[p.id] || 0}</span><span>باع {d.sold[p.id] || 0}</span><span>فاضل {stock?.[p.id] || 0}</span></div></div>)}</div>)
}
