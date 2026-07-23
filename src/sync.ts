import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Expense } from './types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

const client: SupabaseClient | null =
  url && anonKey ? createClient(url, anonKey) : null

export const syncAvailable = client !== null

const SYNC_ID_KEY = 'gastos-diarios:sync-id'

export function loadSyncId(): string {
  return localStorage.getItem(SYNC_ID_KEY) ?? ''
}

export function saveSyncId(syncId: string): void {
  if (syncId) {
    localStorage.setItem(SYNC_ID_KEY, syncId)
  } else {
    localStorage.removeItem(SYNC_ID_KEY)
  }
}

interface ExpenseRow {
  id: string
  sync_id: string
  amount: number
  description: string
  category: string
  date: string
}

function toRow(e: Expense, syncId: string): ExpenseRow {
  return {
    id: e.id,
    sync_id: syncId,
    amount: e.amount,
    description: e.description,
    category: e.category,
    date: e.date,
  }
}

function fromRow(r: ExpenseRow): Expense {
  return {
    id: r.id,
    amount: Number(r.amount),
    description: r.description,
    category: r.category,
    date: r.date,
  }
}

export async function fetchRemote(syncId: string): Promise<Expense[]> {
  if (!client) throw new Error('Sync no configurado')
  const { data, error } = await client
    .from('expenses')
    .select('id, sync_id, amount, description, category, date')
    .eq('sync_id', syncId)
  if (error) throw error
  return (data as ExpenseRow[]).map(fromRow)
}

export async function pushExpenses(
  expenses: Expense[],
  syncId: string,
): Promise<void> {
  if (!client || expenses.length === 0) return
  const { error } = await client
    .from('expenses')
    .upsert(expenses.map((e) => toRow(e, syncId)))
  if (error) throw error
}

export async function deleteRemote(id: string, syncId: string): Promise<void> {
  if (!client) return
  const { error } = await client
    .from('expenses')
    .delete()
    .eq('id', id)
    .eq('sync_id', syncId)
  if (error) throw error
}
