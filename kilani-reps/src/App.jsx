import React, { useEffect, useState } from 'react'
import { useApp } from './store.jsx'
import Login from './pages/Login.jsx'
import Customers from './pages/Customers.jsx'
import Invoice from './pages/Invoice.jsx'
import Close from './pages/Close.jsx'
import MyInvoices from './pages/MyInvoices.jsx'
import { Receipts, Chat, Settings } from './pages/Misc.jsx'
import Days from './pages/Days.jsx'
import CarDay from './pages/CarDay.jsx'

const TABS = [['customers', 'العملاء', '🏪'], ['invoices', 'فواتيرك', '🧾'], ['chat', 'الشات', '💬'], ['receipts', 'الاستلامات', '📦'], ['close', 'قفل اليوم', '🔒'], ['settings', 'الإعدادات', '⚙️']]

export default function App() {
  const { me, toast, online, pending, sync, stock, products } = useApp()
  const carQty = Object.values(stock || {}).reduce((a, n) => a + Math.max(n, 0), 0)
  const [tab, setTab] = useState('customers'), [cust, setCust] = useState(null), [prefill, setPrefill] = useState(null)
  useEffect(() => { try { const t = localStorage.getItem('kl_theme'); if (t) document.documentElement.dataset.theme = t } catch {} }, [])
  return (
    <div className="h-full overflow-auto">
      {!me ? <Login /> : cust ? <Invoice customer={cust} prefill={prefill} onBack={() => { setCust(null); setPrefill(null) }} /> : (
        <>
          {(!online || pending > 0) && <button onClick={sync} className="w-full bg-warn/20 text-warn text-sm py-1.5 safe-t">{!online ? 'أوفلاين — الشغل بيتحفظ على الموبايل' : ''} {pending > 0 ? `· ${pending} فاتورة مستنية مزامنة (اضغط)` : ''}</button>}
          {tab === 'customers' && <Customers onOpen={setCust} />}{tab === 'invoices' && <><div className="m-3 rounded-2xl border border-brand/40 bg-brand/10 p-3 text-sm"><b>📦 فاضل في العربية: {carQty} قطعة</b>{Object.entries(stock || {}).filter(([, n]) => n > 0).map(([id, n]) => <div key={id} className="flex justify-between"><span>{products.find((p) => p.id === +id)?.name || 'صنف ' + id}</span><b>{n}</b></div>)}</div><Days /><MyInvoices /></>}
          {tab === 'chat' && <Chat />}{tab === 'receipts' && <Receipts />}{tab === 'close' && <><CarDay /><Close /></>}{tab === 'settings' && <Settings />}
          <nav className="fixed bottom-0 inset-x-0 bg-card border-t border-line grid grid-cols-6 safe-b z-30">
            {TABS.map(([k, t, i]) => <button key={k} onClick={() => setTab(k)} className={`min-w-0 min-h-[64px] py-1.5 text-[11px] leading-tight ${tab === k ? 'text-brand font-bold' : 'text-mute'}`}><div className="text-2xl leading-8 h-8">{i}</div>{t}</button>)}</nav>
        </>)}
      {toast && <div className={`fixed top-3 inset-x-3 z-[60] rounded-xl px-4 py-3 text-center font-bold shadow-xl ${toast.kind === 'bad' ? 'bg-bad text-white' : 'bg-ok text-white'}`}>{toast.msg}</div>}
    </div>)
}
