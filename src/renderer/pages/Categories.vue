<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">📂 分类管理</h1>
        <p class="page-desc">管理系统预设和自定义的支出分类</p>
      </div>
      <el-button type="warning" @click="showAddDialog" plain round>+ 添加二级分类</el-button>
    </div>

    <div class="category-list">
      <el-card v-for="parent in categoryTree" :key="parent.id" shadow="never" class="parent-card">
        <div class="parent-header" :style="{ borderLeftColor: parent.color }">
          <span class="parent-icon">{{ parent.icon }}</span>
          <span class="parent-name">{{ parent.name }}</span>
          <el-tag :color="parent.color" effect="dark" size="small" round>
            {{ parent.children?.length || 0 }} 个子类
          </el-tag>
        </div>
        <div class="sub-list">
          <el-tag
            v-for="sub in parent.children"
            :key="sub.id"
            size="large"
            class="sub-tag"
            :closable="!sub.isDefault"
            @close="deleteSubCategory(sub)"
            effect="plain"
            round
          >
            {{ sub.icon }} {{ sub.name }}
          </el-tag>
        </div>
      </el-card>
    </div>

    <!-- Add Dialog -->
    <el-dialog v-model="dialogVisible" title="添加二级分类" width="400px" :close-on-click-modal="false">
      <el-form label-position="top">
        <el-form-item label="所属一级分类">
          <el-select v-model="form.parentId" placeholder="请选择" style="width: 100%">
            <el-option v-for="cat in categoryTree" :key="cat.id" :label="cat.icon + ' ' + cat.name" :value="cat.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="分类名称">
          <el-input v-model="form.name" placeholder="例如: 图书" maxlength="10" />
        </el-form-item>
        <el-form-item label="Emoji 图标">
          <el-input v-model="form.icon" placeholder="例如: 📖" maxlength="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="warning" @click="addSubCategory" :disabled="!canAdd">添加</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { Category } from '@shared/types'

const categoryTree = ref<Category[]>([])
const dialogVisible = ref(false)
const form = ref({ parentId: 0, name: '', icon: '📌' })

const canAdd = computed(() => form.value.parentId > 0 && form.value.name.trim().length > 0)

async function loadCategories() {
  try {
    categoryTree.value = await window.api.getCategoryTree()
  } catch (e) {
    console.error('Failed to load categories:', e)
  }
}

function showAddDialog() {
  form.value = { parentId: 0, name: '', icon: '📌' }
  dialogVisible.value = true
}

async function addSubCategory() {
  if (!canAdd.value) return
  try {
    const parent = categoryTree.value.find(c => c.id === form.value.parentId)
    await window.api.addCategory({
      name: form.value.name.trim(),
      icon: form.value.icon || '📌',
      color: parent?.color || '#6B7280',
      parentId: form.value.parentId,
      isDefault: 0,
      sortOrder: 0
    } as any)
    ElMessage.success('添加成功！')
    dialogVisible.value = false
    await loadCategories()
  } catch (e) {
    ElMessage.error('添加失败')
    console.error('Add failed:', e)
  }
}

async function deleteSubCategory(sub: Category) {
  try {
    await ElMessageBox.confirm(`确定要删除"${sub.name}"吗？`, '确认删除', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await window.api.deleteCategory(sub.id)
    ElMessage.success('已删除')
    await loadCategories()
  } catch (e: any) {
    if (e !== 'cancel') console.error('Delete failed:', e)
  }
}

onMounted(loadCategories)
</script>

<style scoped>
.page { max-width: 800px; }
.page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
.page-title { font-size: 24px; font-weight: 700; margin-bottom: 4px; }
.page-desc { color: #9CA3AF; font-size: 14px; }

.category-list { display: flex; flex-direction: column; gap: 12px; }

.parent-card {
  border-radius: 14px !important;
  border: none !important;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06) !important;
}
.parent-card :deep(.el-card__body) { padding: 18px 20px !important; }

.parent-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
  border-left: 4px solid;
  padding-left: 14px;
}
.parent-icon { font-size: 22px; }
.parent-name { font-size: 16px; font-weight: 600; color: #1F2937; flex: 1; }

.sub-list { display: flex; flex-wrap: wrap; gap: 8px; }
.sub-tag {
  cursor: default;
  font-size: 13px;
  padding: 6px 16px !important;
}
</style>
