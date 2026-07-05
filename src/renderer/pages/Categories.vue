<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">📂 分类管理</h1>
        <p class="page-desc">管理系统预设和自定义的支出分类</p>
      </div>
      <div class="header-actions">
        <el-button @click="showAddPrimaryDialog" plain round>+ 添加一级分类</el-button>
        <el-button type="warning" @click="showAddSubDialog()" plain round>+ 添加二级分类</el-button>
      </div>
    </div>

    <div class="category-list">
      <el-card v-for="parent in categoryTree" :key="parent.id" shadow="never" class="parent-card">
        <div class="parent-header" :style="{ borderLeftColor: parent.color }">
          <span class="parent-icon">{{ parent.icon }}</span>
          <span class="parent-name">{{ parent.name }}</span>
          <el-tag v-if="!parent.isDefault" type="info" size="small" round>自定义</el-tag>
          <el-tag :color="parent.color" effect="dark" size="small" round>
            {{ parent.children?.length || 0 }} 个子类
          </el-tag>
          <div v-if="!parent.isDefault" class="parent-actions">
            <el-button @click="showEditDialog(parent)" circle size="small" class="mini-btn">
              ✏️
            </el-button>
            <el-button @click="deleteCategory(parent)" circle size="small" class="mini-btn">
              🗑️
            </el-button>
          </div>
        </div>
        <div class="sub-list">
          <el-tag
            v-for="sub in parent.children"
            :key="sub.id"
            size="large"
            class="sub-tag"
            :class="{ clickable: !sub.isDefault }"
            :closable="!sub.isDefault"
            @close="deleteCategory(sub)"
            @click="!sub.isDefault && showEditDialog(sub)"
            effect="plain"
            round
          >
            {{ sub.icon }} {{ sub.name }}
          </el-tag>
          <span v-if="!parent.children?.length" class="empty-hint">暂无二级分类</span>
        </div>
      </el-card>
    </div>

    <!-- Add/Edit Dialog -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="440px" :close-on-click-modal="false">
      <el-form label-position="top">
        <!-- Parent selector (only for adding subcategory) -->
        <el-form-item v-if="dialogMode === 'add-sub'" label="所属一级分类">
          <el-select v-model="form.parentId" placeholder="请选择一级分类" style="width: 100%">
            <el-option
              v-for="cat in categoryTree"
              :key="cat.id"
              :label="cat.icon + ' ' + cat.name"
              :value="cat.id"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="分类名称">
          <el-input v-model="form.name" placeholder="例如: 图书" maxlength="10" />
        </el-form-item>

        <el-form-item label="Emoji 图标">
          <el-input v-model="form.icon" placeholder="例如: 📖" maxlength="2" />
        </el-form-item>

        <!-- Color picker (only for adding primary category) -->
        <el-form-item v-if="dialogMode === 'add-primary'" label="分类颜色">
          <div class="color-row">
            <el-color-picker v-model="form.color" show-alpha />
            <span class="color-value">{{ form.color }}</span>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="warning" @click="saveCategory" :disabled="!canSave">
          {{ dialogMode.startsWith('add') ? '添加' : '保存' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { Category } from '@shared/types'

type DialogMode = 'add-primary' | 'add-sub' | 'edit'

const categoryTree = ref<Category[]>([])
const dialogVisible = ref(false)
const dialogMode = ref<DialogMode>('add-sub')
const editingId = ref<number | null>(null)
const form = ref({ parentId: 0, name: '', icon: '📌', color: '#6B7280' })

// ── Computed ──

const dialogTitle = computed(() => {
  switch (dialogMode.value) {
    case 'add-primary': return '添加一级分类'
    case 'add-sub': return '添加二级分类'
    case 'edit': return '编辑分类'
  }
})

const canSave = computed(() => {
  if (!form.value.name.trim()) return false
  if (dialogMode.value === 'add-sub' && !form.value.parentId) return false
  return true
})

// ── Data loading ──

async function loadCategories() {
  try {
    categoryTree.value = await window.api.getCategoryTree()
  } catch (e) {
    console.error('Failed to load categories:', e)
  }
}

// ── Dialog openers ──

function showAddPrimaryDialog() {
  dialogMode.value = 'add-primary'
  editingId.value = null
  form.value = { parentId: 0, name: '', icon: '📁', color: '#6B7280' }
  dialogVisible.value = true
}

function showAddSubDialog(parentId?: number) {
  dialogMode.value = 'add-sub'
  editingId.value = null
  form.value = { parentId: parentId || 0, name: '', icon: '📌', color: '#6B7280' }
  dialogVisible.value = true
}

function showEditDialog(cat: Category) {
  dialogMode.value = 'edit'
  editingId.value = cat.id
  form.value = {
    parentId: cat.parentId || 0,
    name: cat.name,
    icon: cat.icon,
    color: cat.color
  }
  dialogVisible.value = true
}

// ── Save / Delete ──

async function saveCategory() {
  if (!canSave.value) return
  try {
    if (dialogMode.value === 'add-primary') {
      await window.api.addCategory({
        name: form.value.name.trim(),
        icon: form.value.icon || '📁',
        color: form.value.color,
        parentId: null,
        isDefault: 0,
        sortOrder: 0
      } as any)
      ElMessage.success('一级分类已添加！')
    } else if (dialogMode.value === 'add-sub') {
      const parent = categoryTree.value.find(c => c.id === form.value.parentId)
      await window.api.addCategory({
        name: form.value.name.trim(),
        icon: form.value.icon || '📌',
        color: parent?.color || '#6B7280',
        parentId: form.value.parentId,
        isDefault: 0,
        sortOrder: 0
      } as any)
      ElMessage.success('二级分类已添加！')
    } else if (dialogMode.value === 'edit') {
      await window.api.updateCategory(editingId.value!, {
        name: form.value.name.trim(),
        icon: form.value.icon || '📌'
      })
      ElMessage.success('分类已更新！')
    }
    dialogVisible.value = false
    await loadCategories()
  } catch (e: any) {
    ElMessage.error(e?.message || '操作失败')
    console.error('Save failed:', e)
  }
}

async function deleteCategory(cat: Category) {
  try {
    await ElMessageBox.confirm(
      `确定要删除"${cat.name}"吗？${cat.parentId === null ? '其下所有二级分类也会被删除。' : ''}`,
      '确认删除',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' }
    )
    await window.api.deleteCategory(cat.id)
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

.header-actions { display: flex; gap: 8px; }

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

.parent-actions { display: flex; gap: 4px; }
.mini-btn {
  width: 28px !important;
  height: 28px !important;
  padding: 0 !important;
  font-size: 13px !important;
  border: 1px solid #E5E7EB !important;
}
.mini-btn:hover { border-color: #F59E0B !important; background: #FFF7ED !important; }

.sub-list { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.sub-tag {
  font-size: 13px;
  padding: 6px 16px !important;
  cursor: default;
  user-select: none;
}
.sub-tag.clickable {
  cursor: pointer;
}
.sub-tag.clickable:hover {
  opacity: 0.8;
  transform: translateY(-1px);
  transition: all 0.15s;
}

.empty-hint { font-size: 13px; color: #D1D5DB; }

.color-row { display: flex; align-items: center; gap: 12px; }
.color-value { font-size: 13px; color: #6B7280; font-family: monospace; }
</style>
