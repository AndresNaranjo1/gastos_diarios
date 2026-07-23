export interface Expense {
  id: string
  amount: number
  description: string
  category: string
  date: string // ISO yyyy-mm-dd
}

export const CATEGORIES = [
  'Comida',
  'Transporte',
  'Hogar',
  'Entretenimiento',
  'Salud',
  'Compras',
  'Otros',
] as const

export type Period = 'day' | 'week' | 'month'
