<template>
  <div class="page">
    <h1 class="page-title">⚙️ 设置</h1>
    <p class="page-desc">应用设置与数据管理</p>

    <el-card shadow="never" class="setting-card">
      <template #header>
        <span class="card-title">💾 数据导出</span>
      </template>
      <p class="card-desc">将所有支出记录导出为 CSV 文件，可用 Excel 打开</p>
      <div class="export-row">
        <el-select v-model="exportRange" placeholder="导出范围" style="width: 180px">
          <el-option label="全部记录" value="all" />
          <el-option label="最近1个月" value="1m" />
          <el-option label="最近3个月" value="3m" />
          <el-option label="最近1年" value="1y" />
        </el-select>
        <el-button type="warning" @click="exportCSV" :loading="exporting" round>📥 导出 CSV</el-button>
      </div>
    </el-card>

    <el-card shadow="never" class="setting-card">
      <template #header>
        <span class="card-title">ℹ️ 关于</span>
      </template>
      <div class="about">
        <p class="about-name">🐑 大咩记账 v1.0.0</p>
        <p class="about-sub">简洁美观的跨平台桌面记账应用</p>
        <el-divider />
        <p class="about-sub">技术栈: Electron + Vue 3 + Element Plus + ECharts + SQLite</p>
        <p class="about-sub">数据存储位置: 本机用户目录 (100% 离线)</p>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

const exportRange = ref('all')
const exporting = ref(false)

async function exportCSV() {
  exporting.value = true
  try {
    const filter: any = {}
    const now = new Date()

    if (exportRange.value === '1m') {
      const d = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate())
      filter.startDate = d.toISOString().slice(0, 10)
    } else if (exportRange.value === '3m') {
      const d = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate())
      filter.startDate = d.toISOString().slice(0, 10)
    } else if (exportRange.value === '1y') {
      const d = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate())
      filter.startDate = d.toISOString().slice(0, 10)
    }

    const result = await window.api.exportToCSV(filter)

    if (result.canceled) {
      // User canceled the save dialog - do nothing
    } else if (result.success) {
      ElMessage.success(`导出成功！${result.count} 条记录已保存`)
    } else {
      ElMessage.error(`导出失败: ${result.error || '未知错误'}`)
    }
  } catch (e) {
    ElMessage.error('导出失败')
    console.error('Export failed:', e)
  } finally {
    exporting.value = false
  }
}
</script>

<style scoped>
.page { max-width: 560px; }
.page-title { font-size: 24px; font-weight: 700; margin-bottom: 4px; }
.page-desc { color: #9CA3AF; font-size: 14px; margin-bottom: 24px; }

.setting-card {
  border-radius: 14px !important;
  border: none !important;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06) !important;
  margin-bottom: 16px;
}
.setting-card :deep(.el-card__header) {
  border-bottom: 1px solid #F3F4F6;
  padding: 14px 20px;
}

.card-title { font-size: 15px; font-weight: 600; }
.card-desc { font-size: 14px; color: #6B7280; margin-bottom: 16px; }

.export-row {
  display: flex;
  gap: 12px;
  align-items: center;
}

.about { padding: 4px 0; }
.about-name { font-size: 17px; font-weight: 600; margin-bottom: 4px; }
.about-sub { font-size: 13px; color: #9CA3AF; margin-bottom: 4px; }
</style>
