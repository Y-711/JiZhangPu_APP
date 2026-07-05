import { contextBridge, ipcRenderer } from 'electron'
import type { Expense, Category, ExpenseFilter } from '../shared/types'

// Expose protected methods that allow the renderer process to use
// ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('api', {
  // Expense CRUD
  getExpenses: (filter?: ExpenseFilter): Promise<Expense[]> =>
    ipcRenderer.invoke('expenses:getAll', filter),

  getExpenseById: (id: number): Promise<Expense | null> =>
    ipcRenderer.invoke('expenses:getById', id),

  addExpense: (expense: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>): Promise<Expense> =>
    ipcRenderer.invoke('expenses:add', expense),

  updateExpense: (id: number, expense: Partial<Expense>): Promise<Expense> =>
    ipcRenderer.invoke('expenses:update', id, expense),

  deleteExpense: (id: number): Promise<void> =>
    ipcRenderer.invoke('expenses:delete', id),

  // Categories
  getCategories: (): Promise<Category[]> =>
    ipcRenderer.invoke('categories:getAll'),

  getCategoryTree: (): Promise<Category[]> =>
    ipcRenderer.invoke('categories:getTree'),

  addCategory: (category: Omit<Category, 'id'>): Promise<Category> =>
    ipcRenderer.invoke('categories:add', category),

  updateCategory: (id: number, category: Partial<Category>): Promise<Category> =>
    ipcRenderer.invoke('categories:update', id, category),

  deleteCategory: (id: number): Promise<void> =>
    ipcRenderer.invoke('categories:delete', id),

  // Statistics
  getMonthlyStats: (year: number, month: number): Promise<any> =>
    ipcRenderer.invoke('stats:monthly', year, month),

  getMonthlyTrend: (months: number): Promise<any> =>
    ipcRenderer.invoke('stats:trend', months),

  // Export
  exportToCSV: (filter?: ExpenseFilter): Promise<{ success: boolean; canceled?: boolean; filePath?: string; count?: number; error?: string }> =>
    ipcRenderer.invoke('export:csv', filter),
})
