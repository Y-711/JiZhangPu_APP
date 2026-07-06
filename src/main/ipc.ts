import { ipcMain, dialog, BrowserWindow } from 'electron'
import { getDatabase } from './database'
import { writeFileSync } from 'fs'
import type { Expense, Category, ExpenseFilter } from '../shared/types'

export function registerIpcHandlers(): void {
  const db = getDatabase()

  // ============ Expenses ============

  ipcMain.handle('expenses:getAll', (_event, filter?: ExpenseFilter) => {
    let query = `
      SELECT e.*,
        c.name as category_name, c.icon as category_icon, c.color as category_color,
        sc.name as subcategory_name
      FROM expenses e
      LEFT JOIN categories c ON e.category_id = c.id
      LEFT JOIN categories sc ON e.subcategory_id = sc.id
      WHERE 1=1
    `
    const params: any[] = []

    if (filter?.keyword) {
      query += ' AND e.note LIKE ?'
      params.push(`%${filter.keyword}%`)
    }
    if (filter?.categoryId) {
      query += ' AND e.category_id = ?'
      params.push(filter.categoryId)
    }
    if (filter?.startDate) {
      query += ' AND e.date >= ?'
      params.push(filter.startDate)
    }
    if (filter?.endDate) {
      query += ' AND e.date <= ?'
      params.push(filter.endDate)
    }
    if (filter?.minAmount) {
      query += ' AND e.amount >= ?'
      params.push(filter.minAmount)
    }
    if (filter?.maxAmount) {
      query += ' AND e.amount <= ?'
      params.push(filter.maxAmount)
    }

    query += ' ORDER BY e.date DESC, e.created_at DESC'

    const pageSize = filter?.pageSize || 50
    const page = filter?.page || 1
    query += ' LIMIT ? OFFSET ?'
    params.push(pageSize, (page - 1) * pageSize)

    const rows = db.prepare(query).all(...params) as any[]
    return rows.map(mapExpenseRow)
  })

  ipcMain.handle('expenses:getById', (_event, id: number) => {
    const row = db.prepare(`
      SELECT e.*,
        c.name as category_name, c.icon as category_icon, c.color as category_color,
        sc.name as subcategory_name
      FROM expenses e
      LEFT JOIN categories c ON e.category_id = c.id
      LEFT JOIN categories sc ON e.subcategory_id = sc.id
      WHERE e.id = ?
    `).get(id) as any
    return row ? mapExpenseRow(row) : null
  })

  ipcMain.handle('expenses:add', (_event, expense: any) => {
    const stmt = db.prepare(`
      INSERT INTO expenses (amount, category_id, subcategory_id, date, note, payment_method)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    const result = stmt.run(
      expense.amount,
      expense.categoryId,
      expense.subcategoryId,
      expense.date,
      expense.note || '',
      expense.paymentMethod || '其他'
    )
    return { id: result.lastInsertRowid as number, ...expense }
  })

  ipcMain.handle('expenses:update', (_event, id: number, updates: any) => {
    const fields: string[] = []
    const params: any[] = []

    if (updates.amount !== undefined) { fields.push('amount = ?'); params.push(updates.amount) }
    if (updates.categoryId !== undefined) { fields.push('category_id = ?'); params.push(updates.categoryId) }
    if (updates.subcategoryId !== undefined) { fields.push('subcategory_id = ?'); params.push(updates.subcategoryId) }
    if (updates.date !== undefined) { fields.push('date = ?'); params.push(updates.date) }
    if (updates.note !== undefined) { fields.push('note = ?'); params.push(updates.note) }
    if (updates.paymentMethod !== undefined) { fields.push('payment_method = ?'); params.push(updates.paymentMethod) }

    if (fields.length === 0) return null

    fields.push("updated_at = datetime('now')")
    params.push(id)

    db.prepare(`UPDATE expenses SET ${fields.join(', ')} WHERE id = ?`).run(...params)
    return { id, ...updates }
  })

  ipcMain.handle('expenses:delete', (_event, id: number) => {
    db.prepare('DELETE FROM expenses WHERE id = ?').run(id)
  })

  // ============ Categories ============

  ipcMain.handle('categories:getAll', () => {
    const rows = db.prepare('SELECT * FROM categories ORDER BY sort_order, id').all() as any[]
    return rows.map(mapCategoryRow)
  })

  ipcMain.handle('categories:getTree', () => {
    const rows = db.prepare('SELECT * FROM categories ORDER BY sort_order, id').all() as any[]
    const categories = rows.map(mapCategoryRow)
    const parents = categories.filter(c => c.parentId === null)
    for (const parent of parents) {
      parent.children = categories.filter(c => c.parentId === parent.id)
    }
    return parents
  })

  ipcMain.handle('categories:add', (_event, category: any) => {
    const stmt = db.prepare(`
      INSERT INTO categories (name, icon, color, parent_id, is_default, sort_order)
      VALUES (?, ?, ?, ?, 0, ?)
    `)
    const result = stmt.run(
      category.name,
      category.icon || '',
      category.color || '#6B7280',
      category.parentId || null,
      category.sortOrder || 0
    )
    return { id: result.lastInsertRowid as number, ...category, isDefault: 0 }
  })

  ipcMain.handle('categories:update', (_event, id: number, updates: any) => {
    // Protect system defaults from modification
    const cat = db.prepare('SELECT is_default FROM categories WHERE id = ?').get(id) as any
    if (!cat) return null
    if (cat.is_default === 1) {
      throw new Error('系统预设分类不可修改')
    }

    const fields: string[] = []
    const params: any[] = []

    if (updates.name !== undefined) { fields.push('name = ?'); params.push(updates.name) }
    if (updates.icon !== undefined) { fields.push('icon = ?'); params.push(updates.icon) }
    if (updates.color !== undefined) { fields.push('color = ?'); params.push(updates.color) }
    if (updates.sortOrder !== undefined) { fields.push('sort_order = ?'); params.push(updates.sortOrder) }

    if (fields.length === 0) return null
    params.push(id)

    db.prepare(`UPDATE categories SET ${fields.join(', ')} WHERE id = ?`).run(...params)
    return { id, ...updates }
  })

  ipcMain.handle('categories:delete', (_event, id: number) => {
    // Only allow deleting user-created categories
    const cat = db.prepare('SELECT is_default FROM categories WHERE id = ?').get(id) as any
    if (cat && cat.is_default === 1) {
      throw new Error('Cannot delete default categories')
    }
    db.prepare('DELETE FROM categories WHERE id = ?').run(id)
  })

  // ============ Statistics ============

  ipcMain.handle('stats:monthly', (_event, year: number, month: number) => {
    const monthStr = `${year}-${String(month).padStart(2, '0')}`
    const rows = db.prepare(`
      SELECT e.*, c.name as category_name, c.icon as category_icon, c.color as category_color
      FROM expenses e
      LEFT JOIN categories c ON e.category_id = c.id
      WHERE strftime('%Y-%m', e.date) = ?
      ORDER BY e.amount DESC
    `).all(monthStr) as any[]

    const totalExpense = rows.reduce((sum: number, r: any) => sum + r.amount, 0)
    const daysInMonth = new Date(year, month, 0).getDate()
    const recordCount = rows.length

    // Category breakdown
    const categoryMap = new Map<number, { amount: number; count: number }>()
    for (const row of rows) {
      const existing = categoryMap.get(row.category_id) || { amount: 0, count: 0 }
      existing.amount += row.amount
      existing.count += 1
      categoryMap.set(row.category_id, existing)
    }

    const categoryBreakdown = Array.from(categoryMap.entries()).map(([catId, data]) => {
      const cat = rows.find((r: any) => r.category_id === catId)
      return {
        categoryId: catId,
        categoryName: cat.category_name,
        categoryIcon: cat.category_icon,
        categoryColor: cat.category_color,
        amount: Math.round(data.amount * 100) / 100,
        percentage: totalExpense > 0 ? Math.round((data.amount / totalExpense) * 10000) / 100 : 0,
        count: data.count
      }
    }).sort((a, b) => b.amount - a.amount)

    return {
      totalExpense: Math.round(totalExpense * 100) / 100,
      dailyAverage: Math.round((totalExpense / daysInMonth) * 100) / 100,
      recordCount,
      categoryBreakdown
    }
  })

  ipcMain.handle('stats:trend', (_event, months: number) => {
    const rows = db.prepare(`
      SELECT strftime('%Y', date) as year, strftime('%m', date) as month,
        SUM(amount) as total, COUNT(*) as count
      FROM expenses
      WHERE date >= date('now', '-' || ? || ' months', 'start of month')
      GROUP BY strftime('%Y-%m', date)
      ORDER BY year, month
    `).all(months) as any[]

    return rows.map((r: any) => ({
      year: parseInt(r.year),
      month: parseInt(r.month),
      total: Math.round(r.total * 100) / 100,
      count: r.count
    }))
  })

  // ============ Export ============

  ipcMain.handle('export:csv', async (_event, filter?: ExpenseFilter) => {
    let query = `
      SELECT e.amount, c.name as category, sc.name as subcategory, e.date, e.note, e.payment_method
      FROM expenses e
      LEFT JOIN categories c ON e.category_id = c.id
      LEFT JOIN categories sc ON e.subcategory_id = sc.id
      WHERE 1=1
    `
    const params: any[] = []

    if (filter?.startDate) { query += ' AND e.date >= ?'; params.push(filter.startDate) }
    if (filter?.endDate) { query += ' AND e.date <= ?'; params.push(filter.endDate) }
    query += ' ORDER BY e.date DESC'

    const rows = db.prepare(query).all(...params) as any[]

    // Build CSV with BOM for Excel Chinese compatibility
    const BOM = '﻿'
    const headers = ['金额', '一级分类', '二级分类', '日期', '备注', '支付方式']
    const csvRows = [headers.join(',')]
    for (const row of rows) {
      csvRows.push([
        row.amount,
        `"${row.category || ''}"`,
        `"${row.subcategory || ''}"`,
        row.date,
        `"${(row.note || '').replace(/"/g, '""')}"`,
        row.payment_method
      ].join(','))
    }
    const csvContent = BOM + csvRows.join('\n')

    // Show save dialog
    const now = new Date()
    const defaultName = `记账APP_导出_${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}.csv`
    const win = BrowserWindow.getFocusedWindow()
    const result = await dialog.showSaveDialog(win!, {
      title: '导出 CSV',
      defaultPath: defaultName,
      filters: [
        { name: 'CSV 文件', extensions: ['csv'] },
        { name: '所有文件', extensions: ['*'] }
      ]
    })

    if (result.canceled || !result.filePath) {
      return { success: false, canceled: true }
    }

    try {
      writeFileSync(result.filePath, csvContent, 'utf-8')
      return { success: true, filePath: result.filePath, count: rows.length }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}

function mapExpenseRow(row: any): Expense {
  return {
    id: row.id,
    amount: row.amount,
    categoryId: row.category_id,
    subcategoryId: row.subcategory_id,
    date: row.date,
    note: row.note,
    paymentMethod: row.payment_method,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    categoryName: row.category_name,
    categoryIcon: row.category_icon,
    categoryColor: row.category_color,
    subcategoryName: row.subcategory_name
  }
}

function mapCategoryRow(row: any): Category {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon,
    color: row.color,
    parentId: row.parent_id,
    isDefault: row.is_default,
    sortOrder: row.sort_order
  }
}
