import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { Expense, Period } from './types'
import { CATEGORIES } from './types'
import { loadExpenses, saveExpenses } from './storage'
import { formatDate, formatMoney, isInPeriod, todayISO } from './dates'
import {
  deleteRemote,
  fetchRemote,
  loadSyncId,
  pushExpenses,
  saveSyncId,
  syncAvailable,
} from './sync'

const PERIOD_LABELS: Record<Period, string> = {
  day: 'Hoy',
  week: 'Esta semana',
  month: 'Este mes',
}

export default function App() {
  const [expenses, setExpenses] = useState<Expense[]>(loadExpenses)
  const [period, setPeriod] = useState<Period>('day')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<string>(CATEGORIES[0])
  const [date, setDate] = useState(todayISO())
  const [syncId, setSyncId] = useState(loadSyncId)
  const [syncInput, setSyncInput] = useState('')
  const [syncStatus, setSyncStatus] = useState('')

  useEffect(() => {
    if (!syncAvailable || !syncId) return
    let cancelled = false
    async function pull() {
      try {
        setSyncStatus('Sincronizando…')
        await pushExpenses(loadExpenses(), syncId)
        const remote = await fetchRemote(syncId)
        if (cancelled) return
        setExpenses(remote)
        saveExpenses(remote)
        setSyncStatus('Sincronizado')
      } catch {
        if (!cancelled) setSyncStatus('Error de sincronización')
      }
    }
    pull()
    return () => {
      cancelled = true
    }
  }, [syncId])

  const filtered = useMemo(
    () =>
      expenses
        .filter((e) => isInPeriod(e.date, period))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [expenses, period],
  )

  const total = useMemo(
    () => filtered.reduce((sum, e) => sum + e.amount, 0),
    [filtered],
  )

  const byCategory = useMemo(() => {
    const map = new Map<string, number>()
    for (const e of filtered) {
      map.set(e.category, (map.get(e.category) ?? 0) + e.amount)
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1])
  }, [filtered])

  function update(next: Expense[]) {
    setExpenses(next)
    saveExpenses(next)
  }

  function addExpense(ev: FormEvent) {
    ev.preventDefault()
    const value = Number(amount)
    if (!value || value <= 0) return
    const expense: Expense = {
      id: crypto.randomUUID(),
      amount: value,
      description: description.trim() || category,
      category,
      date,
    }
    update([expense, ...expenses])
    setAmount('')
    setDescription('')
    if (syncAvailable && syncId) {
      pushExpenses([expense], syncId).catch(() =>
        setSyncStatus('Error de sincronización'),
      )
    }
  }

  function removeExpense(id: string) {
    update(expenses.filter((e) => e.id !== id))
    if (syncAvailable && syncId) {
      deleteRemote(id, syncId).catch(() =>
        setSyncStatus('Error de sincronización'),
      )
    }
  }

  function connectSync(ev: FormEvent) {
    ev.preventDefault()
    const code = syncInput.trim()
    if (!code) return
    saveSyncId(code)
    setSyncId(code)
    setSyncInput('')
  }

  function disconnectSync() {
    saveSyncId('')
    setSyncId('')
    setSyncStatus('')
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <div className="mx-auto max-w-lg px-4 py-8">
        <header className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight">Mis gastos</h1>
          <p className="text-sm text-neutral-500">
            Registra y revisa tus gastos diarios, semanales y mensuales.
          </p>
        </header>

        <form
          onSubmit={addExpense}
          className="mb-6 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm"
        >
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              inputMode="decimal"
              min="1"
              step="any"
              placeholder="Monto"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              className="col-span-2 rounded-xl border border-neutral-200 px-3 py-2 text-lg outline-none focus:border-neutral-400"
            />
            <input
              type="text"
              placeholder="Descripción (opcional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="col-span-2 rounded-xl border border-neutral-200 px-3 py-2 outline-none focus:border-neutral-400"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-neutral-200 bg-white px-3 py-2 outline-none focus:border-neutral-400"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="rounded-xl border border-neutral-200 px-3 py-2 outline-none focus:border-neutral-400"
            />
          </div>
          <button
            type="submit"
            className="mt-3 w-full rounded-xl bg-neutral-900 py-2.5 font-medium text-white transition hover:bg-neutral-700"
          >
            Agregar gasto
          </button>
        </form>

        <div className="mb-4 flex rounded-xl bg-neutral-200/70 p-1">
          {(Object.keys(PERIOD_LABELS) as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`flex-1 rounded-lg py-1.5 text-sm font-medium transition ${
                period === p
                  ? 'bg-white shadow-sm'
                  : 'text-neutral-500 hover:text-neutral-800'
              }`}
            >
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>

        <div className="mb-4 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-neutral-500">
            Total · {PERIOD_LABELS[period].toLowerCase()}
          </p>
          <p className="text-3xl font-semibold tracking-tight">
            {formatMoney(total)}
          </p>
          {byCategory.length > 0 && (
            <div className="mt-3 space-y-1.5">
              {byCategory.map(([cat, sum]) => (
                <div key={cat} className="flex items-center gap-2 text-sm">
                  <span className="w-32 shrink-0 text-neutral-500">{cat}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-100">
                    <div
                      className="h-full rounded-full bg-neutral-800"
                      style={{ width: `${(sum / total) * 100}%` }}
                    />
                  </div>
                  <span className="w-24 shrink-0 text-right tabular-nums">
                    {formatMoney(sum)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <ul className="space-y-2">
          {filtered.length === 0 && (
            <li className="rounded-2xl border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-400">
              Sin gastos en este periodo.
            </li>
          )}
          {filtered.map((e) => (
            <li
              key={e.id}
              className="flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white px-4 py-3 shadow-sm"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{e.description}</p>
                <p className="text-xs text-neutral-500">
                  {e.category} · {formatDate(e.date)}
                </p>
              </div>
              <span className="font-medium tabular-nums">
                {formatMoney(e.amount)}
              </span>
              <button
                onClick={() => removeExpense(e.id)}
                aria-label="Eliminar gasto"
                className="rounded-lg px-2 py-1 text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>

        <section className="mt-8 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-medium">Sincronización entre dispositivos</h2>
          {!syncAvailable && (
            <p className="mt-1 text-sm text-neutral-500">
              No configurada. Define VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY
              para activarla.
            </p>
          )}
          {syncAvailable && !syncId && (
            <form onSubmit={connectSync} className="mt-2 flex gap-2">
              <input
                type="text"
                placeholder="Código de sincronización"
                value={syncInput}
                onChange={(e) => setSyncInput(e.target.value)}
                className="min-w-0 flex-1 rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-neutral-400"
              />
              <button
                type="submit"
                className="rounded-xl bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-700"
              >
                Conectar
              </button>
            </form>
          )}
          {syncAvailable && syncId && (
            <div className="mt-2 flex items-center justify-between gap-2 text-sm">
              <p className="text-neutral-500">
                Código: <span className="font-medium text-neutral-800">{syncId}</span>
                {syncStatus && <span> · {syncStatus}</span>}
              </p>
              <button
                onClick={disconnectSync}
                className="rounded-xl border border-neutral-200 px-3 py-1.5 text-neutral-600 transition hover:bg-neutral-50"
              >
                Desconectar
              </button>
            </div>
          )}
          {syncAvailable && (
            <p className="mt-2 text-xs text-neutral-400">
              Usa el mismo código en tu PC y tu celular para compartir los
              gastos.
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
