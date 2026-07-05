<template>
  <div class="page">
    <h1 class="page-title">📝 记一笔</h1>
    <p class="page-desc">记录今日开销，5秒搞定</p>

    <el-card class="form-card" shadow="never">
      <!-- Amount -->
      <div class="form-item">
        <label class="form-label">金额 (元)</label>
        <el-input
          v-model="amount"
          placeholder="0.00"
          size="large"
          class="amount-input"
          :input-style="{ fontSize: '32px', fontWeight: 700, textAlign: 'center' }"
          @keyup.enter="saveExpense"
          ref="amountInputRef"
        />
      </div>

      <!-- Category Selection -->
      <el-row :gutter="16" class="form-item">
        <el-col :span="12">
          <label class="form-label">一级分类</label>
          <el-select
            v-model="selectedCategoryId"
            placeholder="请选择"
            size="large"
            style="width: 100%"
            @change="onCategoryChange"
          >
            <el-option
              v-for="cat in categoryTree"
              :key="cat.id"
              :label="cat.icon + ' ' + cat.name"
              :value="cat.id"
            />
          </el-select>
        </el-col>
        <el-col :span="12">
          <label class="form-label">二级分类</label>
          <el-select
            v-model="selectedSubcategoryId"
            placeholder="请选择"
            size="large"
            style="width: 100%"
            :disabled="!subcategories.length"
          >
            <el-option
              v-for="sub in subcategories"
              :key="sub.id"
              :label="sub.icon + ' ' + sub.name"
              :value="sub.id"
            />
          </el-select>
        </el-col>
      </el-row>

      <!-- Date & Payment Method -->
      <el-row :gutter="16" class="form-item">
        <el-col :span="12">
          <label class="form-label">日期</label>
          <el-date-picker
            v-model="date"
            type="date"
            placeholder="选择日期"
            size="large"
            style="width: 100%"
            format="YYYY年MM月DD日"
            value-format="YYYY-MM-DD"
          />
        </el-col>
        <el-col :span="12">
          <label class="form-label">支付方式</label>
          <el-select v-model="paymentMethod" size="large" style="width: 100%">
            <el-option
              v-for="pm in paymentMethods"
              :key="pm"
              :label="pm"
              :value="pm"
            />
          </el-select>
        </el-col>
      </el-row>

      <!-- Note -->
      <div class="form-item">
        <label class="form-label">备注 (可选)</label>
        <el-input
          v-model="note"
          placeholder="写点什么..."
          size="large"
          maxlength="100"
          show-word-limit
          @keyup.enter="saveExpense"
        />
      </div>

      <!-- Save Button -->
      <el-button
        type="warning"
        size="large"
        class="save-btn"
        :disabled="!canSave"
        @click="saveExpense"
        :loading="saving"
        round
      >
        💾 保存
      </el-button>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import type { Category } from '@shared/types'

const amount = ref('')
const selectedCategoryId = ref(0)
const selectedSubcategoryId = ref(0)
const date = ref(new Date())
const paymentMethod = ref('微信支付')
const note = ref('')
const saving = ref(false)
const amountInputRef = ref<any>(null)

const categoryTree = ref<Category[]>([])
const paymentMethods = ['微信支付', '支付宝', '银行卡', '现金', '其他']

const subcategories = computed(() => {
  const cat = categoryTree.value.find(c => c.id === selectedCategoryId.value)
  return cat?.children || []
})

const canSave = computed(() => {
  return parseFloat(amount.value) > 0 && selectedCategoryId.value > 0 && selectedSubcategoryId.value > 0
})

function onCategoryChange() {
  selectedSubcategoryId.value = 0
}

async function loadCategories() {
  try {
    categoryTree.value = await window.api.getCategoryTree()
  } catch (e) {
    console.error('Failed to load categories:', e)
  }
}

async function saveExpense() {
  if (!canSave.value || saving.value) return

  saving.value = true
  try {
    // Format date as YYYY-MM-DD
    const d = date.value instanceof Date ? date.value : new Date(date.value)
    const dateStr = d.toISOString().slice(0, 10)

    await window.api.addExpense({
      amount: parseFloat(parseFloat(amount.value).toFixed(2)),
      categoryId: selectedCategoryId.value,
      subcategoryId: selectedSubcategoryId.value,
      date: dateStr,
      note: note.value,
      paymentMethod: paymentMethod.value
    })
    ElMessage.success('保存成功！')
    // Reset form
    amount.value = ''
    note.value = ''
    selectedSubcategoryId.value = 0
    amountInputRef.value?.focus()
  } catch (e) {
    ElMessage.error('保存失败，请重试')
    console.error('Save failed:', e)
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  loadCategories()
  amountInputRef.value?.focus()
})
</script>

<style scoped>
.page { max-width: 560px; }
.page-title { font-size: 24px; font-weight: 700; margin-bottom: 4px; }
.page-desc { color: #9CA3AF; font-size: 14px; margin-bottom: 24px; }

.form-card {
  border-radius: 16px !important;
  border: none !important;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06) !important;
}

.form-card :deep(.el-card__body) {
  padding: 28px;
}

.form-item {
  margin-bottom: 20px;
}

.form-label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: #6B7280;
  margin-bottom: 6px;
}

.save-btn {
  width: 100%;
  margin-top: 8px;
  --el-button-bg-color: #F59E0B;
  --el-button-border-color: #F59E0B;
  --el-button-hover-bg-color: #D97706;
  --el-button-hover-border-color: #D97706;
  font-size: 16px;
  font-weight: 600;
  height: 48px;
}
</style>
