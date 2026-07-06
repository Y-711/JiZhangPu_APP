// Shared TypeScript types for the bookkeeping app

/** 支付方式 */
export type PaymentMethod = '微信支付' | '支付宝' | '银行卡' | '现金' | '其他'

/** 分类 */
export interface Category {
  id: number
  name: string
  icon: string
  color: string
  parentId: number | null
  isDefault: number  // 0 = user-created, 1 = system default
  sortOrder: number
  children?: Category[]  // For tree structure
}

/** 支出记录 */
export interface Expense {
  id: number
  amount: number
  categoryId: number
  subcategoryId: number
  date: string           // YYYY-MM-DD
  note: string
  paymentMethod: PaymentMethod
  createdAt: string      // ISO8601
  updatedAt: string      // ISO8601

  // Joined fields (populated when fetching)
  categoryName?: string
  categoryIcon?: string
  categoryColor?: string
  subcategoryName?: string
}

/** 支出筛选条件 */
export interface ExpenseFilter {
  keyword?: string
  categoryId?: number
  startDate?: string
  endDate?: string
  minAmount?: number
  maxAmount?: number
  page?: number
  pageSize?: number
}

/** 月度统计 */
export interface MonthlyStats {
  totalExpense: number
  dailyAverage: number
  recordCount: number
  categoryBreakdown: CategoryStats[]
}

/** 分类统计 */
export interface CategoryStats {
  categoryId: number
  categoryName: string
  categoryIcon: string
  categoryColor: string
  amount: number
  percentage: number
  count: number
}

/** 月度趋势数据点 */
export interface TrendDataPoint {
  year: number
  month: number
  total: number
  count: number
}
