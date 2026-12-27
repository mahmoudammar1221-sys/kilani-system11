import React, { useState } from 'react'
import { useGet, monthOf, todayStr } from '../lib/hooks.js'
import { api } from '../lib/api.js'
import { egp, parseEgp } from '../lib/money.js'
import { Btn, Card, Field, Table } from '../ui.jsx'
import { useApp } from '../store.jsx'

export default function Staff() {
  const { say } = useApp()
  const [month, setMonth] = useState(monthOf()), s = useGet('/hr', { month })
  const [name, setName] = useState(''), [sal, setSal] = useState(''), [open, setOpen] = useState(null), [amt, setAmt] = useState(''), [ded, setDed] = useState(''), [busy, setBusy] = useState(false), [edit, setEdit] = useState(null), [gone, setGone] = useState(null)
  const run = async (path, opts, ok) => {
    setBusy(true)
    try { await api(path, opts); say(ok); setAmt(''); setDed(''); s.reload(); setBusy(false); return true } catch (e) { say(e.message, 'bad') }
    setBusy(false)
  }
  const now = () => new Date().toTimeString().slice(0, 5)
  const day = (e, body, ok) => run(`/hr/employees/${e.id}/today`, { method: 'PUT', body }, ok)
  return (<div className="p-3 pb-24 space-y-3">
    <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="rounded-xl bg-card2 border border-line px-3 py-1.5" />
    {s.err && <p className="text-bad">{s.err}</p>}
    {gone && <Card className="p-3 flex justify-between items-center"><span>اتحذف {gone.name}</span><Btn kind="ghost" disabled={busy} onClick={async () => { if (await run(`/hr/employees/${gone.id}/restore`, { method: 'POST' }, 'رجع تاني')) setGone(null) }}>↩ تراجع</Btn></Card>}
    {(s.data || []).map((e) => { const t = e.days.find((d) => d.day === todayStr()), live = month === monthOf() && e.paid_c == null; return (
      <Card key={e.id} className="p-3 space-y-2">
        <button className="w-full flex justify-between font-bold" onClick={() => { setOpen(open === e.id ? null : e.id); setAmt(''); setDed(''); setEdit(null) }}><span>{e.name}</span><span>{e.paid_c != null ? `اتصرف ${egp(e.paid_c)}` : `الصافي ${egp(e.net_c)}`}</span></button>
        <div className="flex gap-2 text-center text-sm">
          <span className="flex-1 rounded-xl bg-card2 py-1">✅ حضور {e.days.filter((d) => !d.absent && d.check_in).length}</span>
          <span className="flex-1 rounded-xl bg-card2 py-1 text-bad">⛔ غياب {e.days.filter((d) => d.absent).length}</span>
          <span className="flex-1 rounded-xl bg-card2 py-1">➖ خصم {egp(e.deductions_c)}</span>
          <span className="flex-1 rounded-xl bg-card2 py-1">💵 سلف {egp(e.advances_c)}</span>
        </div>
        {open === e.id && <>
          {edit ? <div className="space-y-2"><Field label="اسم الموظف" value={edit.name} onChange={(x) => setEdit({ ...edit, name: x.target.value })} /><Field label="المرتب الشهري (جنيه)" inputMode="decimal" value={edit.sal} onChange={(x) => setEdit({ ...edit, sal: x.target.value })} />
            <div className="flex gap-2"><Btn kind="ok" disabled={busy || edit.name.trim().length < 2 || !parseEgp(edit.sal)} onClick={async () => { if (await run(`/hr/employees/${e.id}`, { method: 'PATCH', body: { name: edit.name, monthly_c: parseEgp(edit.sal) } }, 'اتعدل')) setEdit(null) }}>حفظ</Btn><Btn kind="ghost" onClick={() => setEdit(null)}>إلغاء</Btn></div></div>
            : <div className="flex gap-2"><Btn kind="ghost" onClick={() => setEdit({ name: e.name, sal: String(e.monthly_c / 100) })}>✎ تعديل</Btn><Btn kind="bad" disabled={busy} onClick={async () => { if (confirm(`تحذف ${e.name}؟`) && await run(`/hr/employees/${e.id}`, { method: 'DELETE' }, 'اتحذف')) setGone({ id: e.id, name: e.name }) }}>🗑 حذف</Btn></div>}
          <div className="text-sm">المرتب {egp(e.monthly_c)} — خصم {egp(e.deductions_c)} — سلف {egp(e.advances_c)}</div>
          {live && <>
            <div className="text-sm">النهارده: {t ? (t.absent ? 'غايب' : `حضور ${t.check_in || '—'} / انصراف ${t.check_out || '—'}`) : 'لسه'}</div>
            <div className="flex gap-2 flex-wrap"><Btn disabled={busy} onClick={() => day(e, { check_in: now() }, 'اتسجل الحضور')}>حضور</Btn><Btn disabled={busy} onClick={() => day(e, { check_out: now() }, 'اتسجل الانصراف')}>انصراف</Btn><Btn kind="bad" disabled={busy} onClick={() => day(e, { absent: true }, 'اتسجل غياب')}>غياب</Btn></div>
            <Field label="خصم التأخير النهارده (جنيه)" inputMode="decimal" value={ded} onChange={(x) => setDed(x.target.value)} /><Btn kind="ghost" disabled={busy || parseEgp(ded) == null} onClick={() => day(e, { deduction_c: parseEgp(ded) }, 'اتسجل الخصم')}>سجل الخصم</Btn>
            <Field label="سلفة (جنيه)" inputMode="decimal" value={amt} onChange={(x) => setAmt(x.target.value)} /><Btn disabled={busy || !parseEgp(amt)} onClick={() => run(`/hr/employees/${e.id}/advance`, { method: 'POST', body: { amount_c: parseEgp(amt) } }, 'اتسجلت السلفة')}>اصرف السلفة</Btn></>}
          <Table head={['سلف', 'المبلغ', '']} rows={e.advances.map((a) => [a.day, egp(a.amount_c), e.paid_c == null ? <button className="text-bad" onClick={() => confirm('تلغي السلفة؟') && run('/hr/advances/' + a.id, { method: 'DELETE' }, 'اتلغت')}>إلغاء</button> : ''])} />
          <Table head={['اليوم', 'حضور', 'انصراف', 'خصم', '']} rows={e.days.map((d) => [d.day, d.absent ? 'غايب' : d.check_in || '—', d.check_out || '—', egp(d.deduction_c), e.paid_c == null ? <button disabled={busy} className="text-bad" onClick={() => confirm(`تتراجع عن تسجيل يوم ${d.day}؟`) && run(`/hr/employees/${e.id}/days/${d.day}`, { method: 'DELETE' }, 'اتلغى تسجيل اليوم')}>↩ تراجع</button> : ''])} />
          {e.paid_c == null && <Btn kind="ok" disabled={busy || e.net_c < 0} onClick={() => confirm(`تصرف ${egp(e.net_c)} لـ${e.name} عن ${month}؟ مش هينفع ترجع`) && run(`/hr/employees/${e.id}/pay?month=${month}`, { method: 'POST' }, 'اتصرف المرتب')}>صرف مرتب الشهر</Btn>}</>}
      </Card>) })}
    <Card className="p-3"><b>موظف جديد</b><Field label="الاسم" value={name} onChange={(e) => setName(e.target.value)} /><Field label="المرتب الشهري (جنيه)" inputMode="decimal" value={sal} onChange={(e) => setSal(e.target.value)} />
      <Btn disabled={busy || name.trim().length < 2 || !parseEgp(sal)} onClick={async () => { await run('/hr/employees', { method: 'POST', body: { name, monthly_c: parseEgp(sal) } }, 'اتضاف'); setName(''); setSal('') }}>إضافة</Btn></Card>
  </div>)
}
