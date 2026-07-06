<template>
  <div class="page">
    <div class="page-header">
      <h1 class="page-title">🐍 贪吃蛇</h1>
      <p class="page-desc">方向键 / WASD 控制方向，吃到食物变长，别撞墙也别撞自己！</p>
    </div>

    <div class="game-wrapper">
      <!-- Score bar -->
      <div class="score-bar">
        <div class="score-item">
          <span class="score-label">🍎 得分</span>
          <span class="score-value">{{ score }}</span>
        </div>
        <div class="score-item">
          <span class="score-label">📏 长度</span>
          <span class="score-value">{{ snake.length }}</span>
        </div>
      </div>

      <!-- Canvas -->
      <div class="canvas-container">
        <canvas
          ref="canvasRef"
          :width="canvasSize"
          :height="canvasSize"
          class="game-canvas"
        />
        <!-- Game Over overlay -->
        <div v-if="gameOver" class="game-over-overlay">
          <div class="game-over-box">
            <p class="game-over-emoji">💀</p>
            <p class="game-over-text">游戏结束</p>
            <p class="game-over-score">最终得分：{{ score }}</p>
            <el-button type="warning" size="large" round @click="restartGame">
              🔄 再来一局
            </el-button>
          </div>
        </div>
        <!-- Win overlay -->
        <div v-if="gameWon" class="game-over-overlay win-overlay">
          <div class="game-over-box">
            <p class="game-over-emoji">🏆</p>
            <p class="game-over-text">恭喜通关！</p>
            <p class="game-over-score">最终得分：{{ score }}</p>
            <el-button type="warning" size="large" round @click="restartGame">
              🔄 再来一局
            </el-button>
          </div>
        </div>
      </div>

      <!-- Controls -->
      <div class="controls-hint">
        <el-button @click="restartGame" size="small" round>🔄 重新开始</el-button>
        <span class="hint-keys">↑ ↓ ← → / W A S D</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

// ── Constants ──
const GRID = 20          // 20×20 grid
const CELL = 25          // pixel per cell
const canvasSize = GRID * CELL  // 500px
const TICK_MS = 150      // game speed

// ── State ──
const canvasRef = ref<HTMLCanvasElement | null>(null)
const score = ref(0)
const gameOver = ref(false)
const gameWon = ref(false)

let snake: { x: number; y: number }[] = []
let food: { x: number; y: number } = { x: 0, y: 0 }
let direction: { x: number; y: number } = { x: 1, y: 0 }
let nextDirection: { x: number; y: number } = { x: 1, y: 0 }
let timer: ReturnType<typeof setInterval> | null = null

// ── Helpers ──

function randomFood(): { x: number; y: number } | null {
  const free: { x: number; y: number }[] = []
  for (let x = 0; x < GRID; x++) {
    for (let y = 0; y < GRID; y++) {
      if (!snake.some(s => s.x === x && s.y === y)) {
        free.push({ x, y })
      }
    }
  }
  if (free.length === 0) return null // board full → win
  return free[Math.floor(Math.random() * free.length)]
}

// ── Drawing ──

function draw() {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Background
  ctx.fillStyle = '#F5F5F4'
  ctx.fillRect(0, 0, canvasSize, canvasSize)

  // Grid lines
  ctx.strokeStyle = '#E5E7EB'
  ctx.lineWidth = 0.5
  for (let i = 0; i <= GRID; i++) {
    ctx.beginPath()
    ctx.moveTo(i * CELL, 0)
    ctx.lineTo(i * CELL, canvasSize)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, i * CELL)
    ctx.lineTo(canvasSize, i * CELL)
    ctx.stroke()
  }

  // Food (with pulse effect)
  const pulse = Math.sin(Date.now() / 200) * 2
  const foodCx = food.x * CELL + CELL / 2
  const foodCy = food.y * CELL + CELL / 2
  const foodR = CELL / 2 - 2 + pulse
  ctx.fillStyle = '#EF4444'
  ctx.beginPath()
  ctx.arc(foodCx, foodCy, foodR, 0, Math.PI * 2)
  ctx.fill()
  // Food highlight
  ctx.fillStyle = 'rgba(255,255,255,0.35)'
  ctx.beginPath()
  ctx.arc(foodCx - foodR * 0.25, foodCy - foodR * 0.25, foodR * 0.35, 0, Math.PI * 2)
  ctx.fill()

  // Snake
  for (let i = snake.length - 1; i >= 0; i--) {
    const s = snake[i]
    const pad = 2
    const x = s.x * CELL + pad
    const y = s.y * CELL + pad
    const w = CELL - pad * 2
    const h = CELL - pad * 2
    const radius = 6

    if (i === 0) {
      ctx.fillStyle = '#D97706'
    } else {
      const ratio = i / snake.length
      const r = Math.round(245 - ratio * 30)
      const g = Math.round(158 - ratio * 60)
      const b = Math.round(11 + ratio * 40)
      ctx.fillStyle = `rgb(${r},${g},${b})`
    }

    ctx.beginPath()
    ctx.moveTo(x + radius, y)
    ctx.lineTo(x + w - radius, y)
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
    ctx.lineTo(x + w, y + h - radius)
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
    ctx.lineTo(x + radius, y + h)
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
    ctx.lineTo(x, y + radius)
    ctx.quadraticCurveTo(x, y, x + radius, y)
    ctx.closePath()
    ctx.fill()

    // Eyes on head
    if (i === 0) {
      const eyeR = 2.5
      let ex1: number, ey1: number, ex2: number, ey2: number
      const cx = s.x * CELL + CELL / 2
      const cy = s.y * CELL + CELL / 2
      const offset = 5

      if (direction.x === 1) {
        ex1 = cx + 3; ey1 = cy - offset; ex2 = cx + 3; ey2 = cy + offset
      } else if (direction.x === -1) {
        ex1 = cx - 3; ey1 = cy - offset; ex2 = cx - 3; ey2 = cy + offset
      } else if (direction.y === -1) {
        ex1 = cx - offset; ey1 = cy - 3; ex2 = cx + offset; ey2 = cy - 3
      } else {
        ex1 = cx - offset; ey1 = cy + 3; ex2 = cx + offset; ey2 = cy + 3
      }

      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.arc(ex1, ey1, eyeR, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(ex2, ey2, eyeR, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#1F2937'
      ctx.beginPath()
      ctx.arc(ex1, ey1, 1.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(ex2, ey2, 1.2, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

// ── Game loop ──

function tick() {
  direction = { ...nextDirection }

  const head = snake[0]
  const newHead = { x: head.x + direction.x, y: head.y + direction.y }

  // Wall collision
  if (newHead.x < 0 || newHead.x >= GRID || newHead.y < 0 || newHead.y >= GRID) {
    endGame()
    return
  }

  // Self collision
  const willGrow = newHead.x === food.x && newHead.y === food.y
  const checkBody = willGrow ? snake : snake.slice(0, -1)
  if (checkBody.some(s => s.x === newHead.x && s.y === newHead.y)) {
    endGame()
    return
  }

  // Move snake
  snake.unshift(newHead)

  if (willGrow) {
    score.value += 10
    const newFood = randomFood()
    if (newFood === null) {
      // Board is full — player wins!
      snake.pop() // undo the tail-keep so length display is accurate
      draw()
      winGame()
      return
    }
    food = newFood
  } else {
    snake.pop()
  }

  draw()
}

function startGame() {
  const cx = Math.floor(GRID / 2)
  const cy = Math.floor(GRID / 2)
  snake = [
    { x: cx, y: cy },
    { x: cx - 1, y: cy },
    { x: cx - 2, y: cy }
  ]
  direction = { x: 1, y: 0 }
  nextDirection = { x: 1, y: 0 }
  score.value = 0
  gameOver.value = false
  gameWon.value = false
  const newFood = randomFood()
  if (newFood) food = newFood
  draw()
}

function endGame() {
  gameOver.value = true
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

function winGame() {
  gameWon.value = true
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

function restartGame() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
  startGame()
  timer = setInterval(tick, TICK_MS)
}

// ── Input ──

function onKeydown(e: KeyboardEvent) {
  const key = e.key.toLowerCase()
  const keyMap: Record<string, { x: number; y: number }> = {
    arrowup:    { x: 0, y: -1 },
    arrowdown:  { x: 0, y: 1 },
    arrowleft:  { x: -1, y: 0 },
    arrowright: { x: 1, y: 0 },
    w: { x: 0, y: -1 },
    s: { x: 0, y: 1 },
    a: { x: -1, y: 0 },
    d: { x: 1, y: 0 }
  }

  const newDir = keyMap[key]
  if (!newDir) return

  e.preventDefault()

  // Prevent reverse direction
  if (newDir.x === -direction.x && newDir.y === -direction.y) return
  // Prevent same direction repeat
  if (newDir.x === direction.x && newDir.y === direction.y) return

  nextDirection = newDir
}

// ── Lifecycle ──

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  startGame()
  timer = setInterval(tick, TICK_MS)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  if (timer) {
    clearInterval(timer)
    timer = null
  }
})
</script>

<style scoped>
.page { max-width: 600px; }
.page-title { font-size: 24px; font-weight: 700; margin-bottom: 4px; }
.page-desc { color: #9CA3AF; font-size: 14px; margin-bottom: 20px; }

.game-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.score-bar {
  display: flex;
  gap: 32px;
  margin-bottom: 16px;
}

.score-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.score-label {
  font-size: 13px;
  color: #9CA3AF;
}

.score-value {
  font-size: 28px;
  font-weight: 700;
  color: #F59E0B;
}

.canvas-container {
  position: relative;
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(0,0,0,0.08);
}

.game-canvas {
  display: block;
  outline: none;
}

.game-over-overlay {
  position: absolute;
  inset: 0;
  background: rgba(31, 41, 55, 0.75);
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(3px);
}

.win-overlay {
  background: rgba(16, 185, 129, 0.8);
}

.game-over-box {
  text-align: center;
  color: #fff;
}

.game-over-emoji {
  font-size: 48px;
  margin-bottom: 8px;
}

.game-over-text {
  font-size: 24px;
  font-weight: 700;
  margin-bottom: 8px;
}

.game-over-score {
  font-size: 16px;
  color: #FCD34D;
  margin-bottom: 20px;
}

.controls-hint {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 16px;
}

.hint-keys {
  font-size: 13px;
  color: #9CA3AF;
  font-family: monospace;
}
</style>
