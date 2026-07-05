/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

interface Window {
  api: {
    // Expenses
    getExpenses: (filter?: import('../shared/types').ExpenseFilter) => Promise<import('../shared/types').Expense[]>
    getExpenseById: (id: number) => Promise<import('../shared/types').Expense | null>
    addExpense: (expense: Omit<import('../shared/types').Expense, 'id' | 'createdAt' | 'updatedAt'>) => Promise<import('../shared/types').Expense>
    updateExpense: (id: number, expense: Partial<import('../shared/types').Expense>) => Promise<import('../shared/types').Expense>
    deleteExpense: (id: number) => Promise<void>

    // Categories
    getCategories: () => Promise<import('../shared/types').Category[]>
    getCategoryTree: () => Promise<import('../shared/types').Category[]>
    addCategory: (category: Omit<import('../shared/types').Category, 'id'>) => Promise<import('../shared/types').Category>
    updateCategory: (id: number, category: Partial<import('../shared/types').Category>) => Promise<import('../shared/types').Category>
    deleteCategory: (id: number) => Promise<void>

    // Statistics
    getMonthlyStats: (year: number, month: number) => Promise<import('../shared/types').MonthlyStats>
    getMonthlyTrend: (months: number) => Promise<import('../shared/types').TrendDataPoint[]>

    // Export
    exportToCSV: (filter?: import('../shared/types').ExpenseFilter) => Promise<{
      success: boolean
      canceled?: boolean
      filePath?: string
      count?: number
      error?: string
    }>
  }
}
