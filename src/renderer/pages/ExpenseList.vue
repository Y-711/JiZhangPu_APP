<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">📋 账单</h1>
        <p class="page-desc">查看和管理所有支出记录</p>
      </div>
    </div>

    <!-- Filter Bar -->
    <el-card class="filter-card" shadow="never">
      <el-row :gutter="12" align="middle">
        <el-col :span="8">
          <el-input
            v-model="filterKeyword"
            placeholder="搜索备注..."
            clearable
            :prefix-icon="Search"
            @input="loadExpenses"
          />
        </el-col>
        <el-col :span="6">
          <el-select v-model="filterCategoryId" placeholder="筛选分类" clearable style="width: 100%" @change="loadExpenses">
            <el-option v-for="cat in parentCategories" :key="cat.id" :label="cat.icon + ' ' + cat.name" :value="cat.id" />
          </el-select>
        </el-col>
        <el-col :span="5">
          <el-date-picker
            v-model="filterDateRange"
            type="month"
            placeholder="选择月份"
            format="YYYY年MM月"
            value-format="YYYY-MM"
            style="width: 100%"
            @change="loadExpenses"
          />
        </el-col>
        <el-col :span="5">
          <span class="period-total" v-if="periodTotal > 0">
            合计: <strong>¥{{ periodTotal.toFixed(2) }}</strong>
          </span>
        </el-col>
      </el-row>
    </el-card>

    <!-- Expense Table -->
    <el-card class="table-card" shadow="never">
      <el-table :data="expenses" style="width: 100%" stripe :default-sort="{ prop: 'date', order: 'descending' }" v-loading="loading">
        <el-table-column label="分类" min-width="160">
          <template #default="{ row }">
            <span class="cat-icon">{{ row.categoryIcon }}</span>
            <span class="cat-name">{{ row.subcategoryName || row.categoryName }}</span>
          </template>
        </el-table-column>
        <el-table-column label="金额" width="140" sortable prop="amount">
          <template #default="{ row }">
            <span class="expense-amount">-¥{{ row.amount.toFixed(2) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="日期" width="130" sortable prop="date">
          <template #default="{ row }">
            {{ row.date }}
          </template>
        </el-table-column>
        <el-table-column label="支付方式" width="100" prop="paymentMethod" />
        <el-table-column label="备注" min-width="140" prop="note">
          <template #default="{ row }">
            <span v-if="row.note" class="note-text">{{ row.note }}</span>
            <span v-else class="note-empty">—</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="startEdit(row)">编辑</el-button>
            <el-button type="danger" link size="small" @click="deleteExpense(row.id)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- Edit Dialog -->
    <el-dialog v-model="editVisible" title="编辑记录" width="420px" :close-on-click-modal="false">
      <el-form v-if="editingExpense" label-position="top">
        <el-form-item label="金额 (元)">
          <el-input v-model="editForm.amount" type="number" step="0.01" />
        </el-form-item>
        <el-form-item label="日期">
          <el-date-picker
            v-model="editForm.date"
            type="date"
            placeholder="选择日期"
            style="width: 100%"
            format="YYYY年MM月DD日"
            value-format="YYYY-MM-DD"
          />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="editForm.note" maxlength="100" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="warning" @click="saveEdit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import type { Expense, Category } from '@shared/types'

const expenses = ref<Expense[]>([])
const parentCategories = ref<Category[]>([])
const loading = ref(false)

// Filters
const filterKeyword = ref('')
const filterCategoryId = ref<number | null>(null)
const filterDateRange = ref('')
const periodTotal = ref(0)

// Edit state
const editVisible = ref(false)
const editingExpense = ref<Expense | null>(null)
const editForm = ref({ amount: 0, date: '', note: '' })

async function loadCategories() {
  try {
    const tree = await window.api.getCategoryTree()
    parentCategories.value = tree
  } catch (e) {
    console.error('Failed to load categories:', e)
  }
}

async function loadExpenses() {
  loading.value = true
  try {
    const filter: any = { pageSize: 200 }
    if (filterKeyword.value) filter.keyword = filterKeyword.value
    if (filterCategoryId.value) filter.categoryId = filterCategoryId.value
    if (filterDateRange.value) {
      const [year, month] = filterDateRange.value.split('-')
      filter.startDate = `${year}-${month}-01`
      // Last day of month
      const lastDay = new Date(parseInt(year), parseInt(month), 0).getDate()
      filter.endDate = `${year}-${month}-${String(lastDay).padStart(2, '0')}`
    }
    expenses.value = await window.api.getExpenses(filter)
    periodTotal.value = expenses.value.reduce((sum, e) => sum + e.amount, 0)
  } catch (e) {
    console.error('Failed to load expenses:', e)
  } finally {
    loading.value = false
  }
}

async function deleteExpense(id: number) {
  try {
    await ElMessageBox.confirm('确定要删除这条记录吗？', '确认删除', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await window.api.deleteExpense(id)
    ElMessage.success('已删除')
    await loadExpenses()
  } catch (e: any) {
    if (e !== 'cancel') console.error('Delete failed:', e)
  }
}

function startEdit(expense: Expense) {
  editingExpense.value = expense
  editForm.value = {
    amount: expense.amount,
    date: expense.date,
    note: expense.note
  }
  editVisible.value = true
}

async function saveEdit() {
  if (!editingExpense.value) return
  try {
    await window.api.updateExpense(editingExpense.value.id, {
      amount: editForm.value.amount,
      date: editForm.value.date,
      note: editForm.value.note
    })
    editVisible.value = false
    ElMessage.success('已更新')
    await loadExpenses()
  } catch (e) {
    ElMessage.error('更新失败')
    console.error('Update failed:', e)
  }
}

onMounted(() => {
  loadCategories()
  loadExpenses()
})
</script>

<style scoped>
.page { max-width: 900px; }
.page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
.page-title { font-size: 24px; font-weight: 700; margin-bottom: 4px; }
.page-desc { color: #9CA3AF; font-size: 14px; }

.filter-card { margin-bottom: 16px; border-radius: 14px !important; border: none !important; box-shadow: 0 1px 3px rgba(0,0,0,0.06) !important; }
.filter-card :deep(.el-card__body) { padding: 16px 20px !important; }

.table-card { border-radius: 14px !important; border: none !important; box-shadow: 0 1px 3px rgba(0,0,0,0.06) !important; }
.table-card :deep(.el-card__body) { padding: 0 !important; }

.cat-icon { font-size: 18px; margin-right: 6px; vertical-align: middle; }
.cat-name { font-size: 14px; font-weight: 500; color: #374151; vertical-align: middle; }

.expense-amount { color: #EF4444; font-weight: 600; font-size: 15px; }

.note-text { color: #6B7280; font-size: 13px; }
.note-empty { color: #D1D5DB; }

.period-total { font-size: 15px; color: #374151; display: block; text-align: right; padding: 8px 0; }
.period-total strong { color: #EF4444; font-size: 18px; }
</style>
