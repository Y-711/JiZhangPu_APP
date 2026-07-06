<template>
  <div class="app-layout">
    <el-menu
      :default-active="activeRoute"
      class="sidebar-menu"
      background-color="#FFFFFF"
      text-color="#6B7280"
      active-text-color="#F59E0B"
      router
    >
      <div class="logo">
        <span class="logo-icon">🐑</span>
        <span class="logo-text">记账APP</span>
      </div>
      <el-menu-item index="/add">
        <span class="menu-icon">📝</span>
        <span>记一笔</span>
      </el-menu-item>
      <el-menu-item index="/expenses">
        <span class="menu-icon">📋</span>
        <span>账单</span>
      </el-menu-item>
      <el-menu-item index="/statistics">
        <span class="menu-icon">📊</span>
        <span>统计</span>
      </el-menu-item>
      <el-menu-item index="/categories">
        <span class="menu-icon">📂</span>
        <span>分类</span>
      </el-menu-item>
      <el-menu-item index="/snake">
        <span class="menu-icon">🐍</span>
        <span>贪吃蛇</span>
      </el-menu-item>
      <el-menu-item index="/settings">
        <span class="menu-icon">⚙️</span>
        <span>设置</span>
      </el-menu-item>
    </el-menu>
    <main class="main-content">
      <router-view />
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const activeRoute = computed(() => route.path)
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", "PingFang SC", sans-serif;
  background: #FAFAF9;
  color: #1F2937;
}

#app {
  width: 100vw;
  height: 100vh;
}

.app-layout {
  display: flex;
  height: 100vh;
}

/* Sidebar */
.sidebar-menu {
  width: 200px;
  min-width: 200px;
  border-right: 1px solid #F3F4F6 !important;
  user-select: none;
}

.sidebar-menu .el-menu-item {
  height: 44px;
  line-height: 44px;
  margin: 2px 8px;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 500;
}

.sidebar-menu .el-menu-item:hover {
  background: #FEF3C7 !important;
}

.sidebar-menu .el-menu-item.is-active {
  background: #FEF3C7 !important;
  font-weight: 600;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 24px 20px;
  margin-bottom: 8px;
  border-bottom: 1px solid #F3F4F6;
}

.logo-icon {
  font-size: 28px;
}

.logo-text {
  font-size: 20px;
  font-weight: 700;
  color: #1F2937;
}

.menu-icon {
  font-size: 18px;
  width: 24px;
  text-align: center;
  margin-right: 2px;
}

/* Main Content */
.main-content {
  flex: 1;
  overflow-y: auto;
  padding: 32px 40px;
}

.main-content::-webkit-scrollbar {
  width: 6px;
}

.main-content::-webkit-scrollbar-track {
  background: transparent;
}

.main-content::-webkit-scrollbar-thumb {
  background: #E5E7EB;
  border-radius: 3px;
}
</style>
