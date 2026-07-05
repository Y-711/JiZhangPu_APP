<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">📊 统计</h1>
        <p class="page-desc">消费数据分析与趋势</p>
      </div>
      <el-select v-model="selectedMonth" size="large" style="width: 180px" @change="loadStats">
        <el-option v-for="m in monthOptions" :key="m.value" :label="m.label" :value="m.value" />
      </el-select>
    </div>

    <!-- Summary Cards -->
    <el-row :gutter="16" class="summary-row">
      <el-col :span="8">
        <el-card shadow="never" class="stat-card">
          <div class="stat-label">当月总支出</div>
          <div class="stat-value total">¥{{ stats.totalExpense.toFixed(2) }}</div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="never" class="stat-card">
          <div class="stat-label">日均支出</div>
          <div class="stat-value">¥{{ stats.dailyAverage.toFixed(2) }}</div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="never" class="stat-card">
          <div class="stat-label">记录笔数</div>
          <div class="stat-value">{{ stats.recordCount }} 笔</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- Charts Row -->
    <el-row :gutter="16">
      <el-col :span="12">
        <el-card shadow="never" class="chart-card">
          <template #header>
            <span class="chart-title">分类占比</span>
          </template>
          <div v-if="stats.categoryBreakdown.length === 0" class="chart-empty">
            <span class="empty-icon">📊</span>
            <p>本月暂无数据</p>
          </div>
          <v-chart v-else :option="pieChartOption" autoresize class="chart" />
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card shadow="never" class="chart-card">
          <template #header>
            <span class="chart-title">近12个月趋势</span>
          </template>
          <div v-if="trendData.length === 0" class="chart-empty">
            <span class="empty-icon">📈</span>
            <p>暂无趋势数据</p>
          </div>
          <v-chart v-else :option="barChartOption" autoresize class="chart" />
        </el-card>
      </el-col>
    </el-row>

    <!-- Category Detail -->
    <el-card shadow="never" class="detail-card" v-if="stats.categoryBreakdown.length > 0">
      <template #header>
        <span class="chart-title">分类明细</span>
      </template>
      <div class="breakdown-list">
        <div v-for="cat in stats.categoryBreakdown" :key="cat.categoryId" class="breakdown-item">
          <div class="breakdown-top">
            <div class="breakdown-left">
              <span class="breakdown-icon">{{ cat.categoryIcon }}</span>
              <span class="breakdown-name">{{ cat.categoryName }}</span>
            </div>
            <div class="breakdown-right">
              <span class="breakdown-amount">¥{{ cat.amount.toFixed(2) }}</span>
              <span class="breakdown-pct">{{ cat.percentage }}%</span>
            </div>
          </div>
          <el-progress
            :percentage="cat.percentage"
            :color="cat.categoryColor"
            :show-text="false"
            :stroke-width="8"
          />
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import type { MonthlyStats, TrendDataPoint } from '@shared/types'

const now = new Date()
const selectedMonth = ref(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`)

const stats = ref<MonthlyStats>({
  totalExpense: 0,
  dailyAverage: 0,
  recordCount: 0,
  categoryBreakdown: []
})

const trendData = ref<TrendDataPoint[]>([])

// Generate month options for the last 12 months
const monthOptions = computed(() => {
  const options = []
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const label = `${d.getFullYear()}年${d.getMonth() + 1}月`
    options.push({ value, label })
  }
  return options
})

// Pie Chart Config
const pieChartOption = computed(() => ({
  tooltip: {
    trigger: 'item' as const,
    formatter: '{b}: ¥{c} ({d}%)'
  },
  legend: {
    orient: 'vertical' as const,
    right: 0,
    top: 'center',
    textStyle: { fontSize: 12 }
  },
  series: [{
    type: 'pie' as const,
    radius: ['50%', '75%'],
    center: ['40%', '50%'],
    avoidLabelOverlap: false,
    itemStyle: {
      borderRadius: 4,
      borderColor: '#fff',
      borderWidth: 2
    },
    label: {
      show: false
    },
    emphasis: {
      label: {
        show: true,
        fontSize: 14,
        fontWeight: 'bold'
      }
    },
    data: stats.value.categoryBreakdown.map(cat => ({
      value: cat.amount,
      name: cat.categoryName,
      itemStyle: { color: cat.categoryColor }
    }))
  }]
}))

// Bar Chart Config
const barChartOption = computed(() => {
  const labels = trendData.value.map(d => `${d.month}月`)
  const values = trendData.value.map(d => d.total)

  return {
    tooltip: {
      trigger: 'axis' as const,
      formatter: (params: any) => {
        const p = params[0]
        return `${p.name}<br/>总支出: <b>¥${p.value.toFixed(2)}</b>`
      }
    },
    grid: {
      left: 8,
      right: 8,
      bottom: 4,
      top: 8,
      containLabel: true
    },
    xAxis: {
      type: 'category' as const,
      data: labels,
      axisLabel: { fontSize: 11, color: '#9CA3AF' },
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#E5E7EB' } }
    },
    yAxis: {
      type: 'value' as const,
      axisLabel: {
        fontSize: 11,
        color: '#9CA3AF',
        formatter: (v: number) => v >= 10000 ? (v / 10000).toFixed(1) + '万' : v.toString()
      },
      splitLine: { lineStyle: { color: '#F3F4F6', type: 'dashed' } }
    },
    series: [{
      type: 'bar' as const,
      data: values,
      itemStyle: {
        color: '#F59E0B',
        borderRadius: [6, 6, 0, 0]
      },
      barMaxWidth: 32,
      emphasis: {
        itemStyle: { color: '#D97706' }
      }
    }]
  }
})

async function loadStats() {
  const [yearStr, monthStr] = selectedMonth.value.split('-')
  const year = parseInt(yearStr)
  const month = parseInt(monthStr)

  try {
    stats.value = await window.api.getMonthlyStats(year, month)
  } catch (e) {
    console.error('Failed to load stats:', e)
  }
}

async function loadTrend() {
  try {
    trendData.value = await window.api.getMonthlyTrend(12)
  } catch (e) {
    console.error('Failed to load trend:', e)
  }
}

onMounted(() => {
  loadStats()
  loadTrend()
})
</script>

<style scoped>
.page { max-width: 900px; }
.page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
.page-title { font-size: 24px; font-weight: 700; margin-bottom: 4px; }
.page-desc { color: #9CA3AF; font-size: 14px; }

.summary-row { margin-bottom: 16px; }

.stat-card {
  border-radius: 14px !important;
  border: none !important;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06) !important;
  text-align: center;
}
.stat-card :deep(.el-card__body) { padding: 20px !important; }

.stat-label { font-size: 13px; color: #9CA3AF; margin-bottom: 8px; }
.stat-value { font-size: 24px; font-weight: 700; color: #1F2937; }
.stat-value.total { color: #EF4444; font-size: 28px; }

.chart-card {
  border-radius: 14px !important;
  border: none !important;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06) !important;
  margin-bottom: 16px;
}
.chart-card :deep(.el-card__body) { padding: 12px !important; }
.chart-card :deep(.el-card__header) {
  border-bottom: 1px solid #F3F4F6;
  padding: 14px 20px;
}

.chart-title { font-size: 15px; font-weight: 600; color: #1F2937; }

.chart { height: 280px; }

.chart-empty { text-align: center; padding: 60px 20px; color: #9CA3AF; }
.empty-icon { font-size: 40px; display: block; margin-bottom: 8px; }

.detail-card {
  border-radius: 14px !important;
  border: none !important;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06) !important;
}
.detail-card :deep(.el-card__header) {
  border-bottom: 1px solid #F3F4F6;
  padding: 14px 20px;
}
.detail-card :deep(.el-card__body) { padding: 20px !important; }

.breakdown-list { display: flex; flex-direction: column; gap: 16px; }
.breakdown-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.breakdown-left { display: flex; align-items: center; gap: 8px; }
.breakdown-icon { font-size: 20px; }
.breakdown-name { font-size: 14px; font-weight: 500; color: #374151; }
.breakdown-right { display: flex; align-items: center; gap: 12px; }
.breakdown-amount { font-size: 15px; font-weight: 600; color: #1F2937; }
.breakdown-pct { font-size: 13px; color: #9CA3AF; min-width: 45px; text-align: right; }
</style>
