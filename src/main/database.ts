import Database from 'better-sqlite3'
import { join } from 'path'
import { app } from 'electron'

let db: Database.Database | null = null

export function getDatabase(): Database.Database {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.')
  }
  return db
}

export function initDatabase(): void {
  const dbPath = join(app.getPath('userData'), 'damie-tracker.db')
  db = new Database(dbPath)

  // Enable WAL mode for better performance
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

  createTables()
  seedCategories()
}

function createTables(): void {
  if (!db) return

  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      icon TEXT DEFAULT '',
      color TEXT DEFAULT '#6B7280',
      parent_id INTEGER DEFAULT NULL,
      is_default INTEGER DEFAULT 1,
      sort_order INTEGER DEFAULT 0,
      FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount REAL NOT NULL CHECK(amount > 0),
      category_id INTEGER NOT NULL,
      subcategory_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      note TEXT DEFAULT '',
      payment_method TEXT NOT NULL DEFAULT '其他',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(id),
      FOREIGN KEY (subcategory_id) REFERENCES categories(id)
    );

    CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date);
    CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category_id);
    CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id);
  `)
}

function seedCategories(): void {
  if (!db) return

  const count = db.prepare('SELECT COUNT(*) as count FROM categories').get() as { count: number }
  if (count.count > 0) return // Already seeded

  const insert = db.prepare(
    'INSERT INTO categories (id, name, icon, color, parent_id, is_default, sort_order) VALUES (?, ?, ?, ?, ?, 1, ?)'
  )

  const categories: [number, string, string, string, number | null, number][] = [
    // 1. 餐饮饮食
    [1, '餐饮饮食', '🍜', '#F97316', null, 0],
    [11, '早/午/晚餐', '🍚', '#F97316', 1, 0],
    [12, '零食饮料', '🧋', '#F97316', 1, 1],
    [13, '外卖配送', '🛵', '#F97316', 1, 2],
    [14, '聚餐请客', '🍽️', '#F97316', 1, 3],
    [15, '食材采购', '🥬', '#F97316', 1, 4],
    // 2. 交通出行
    [2, '交通出行', '🚗', '#3B82F6', null, 1],
    [21, '公共交通', '🚌', '#3B82F6', 2, 0],
    [22, '网约车/出租', '🚕', '#3B82F6', 2, 1],
    [23, '加油充电', '⛽', '#3B82F6', 2, 2],
    [24, '停车过路', '🅿️', '#3B82F6', 2, 3],
    [25, '长途差旅', '✈️', '#3B82F6', 2, 4],
    // 3. 居家生活
    [3, '居家生活', '🏠', '#78716C', null, 2],
    [31, '房租/房贷', '🏠', '#78716C', 3, 0],
    [32, '物业水电', '💡', '#78716C', 3, 1],
    [33, '家居家装', '🛋️', '#78716C', 3, 2],
    [34, '日用百货', '🧹', '#78716C', 3, 3],
    [35, '维修保养', '🔧', '#78716C', 3, 4],
    // 4. 通讯数码
    [4, '通讯数码', '📱', '#8B5CF6', null, 3],
    [41, '话费流量', '📞', '#8B5CF6', 4, 0],
    [42, '宽带网络', '🌐', '#8B5CF6', 4, 1],
    [43, '软件订阅', '💾', '#8B5CF6', 4, 2],
    [44, '数码配件', '🎧', '#8B5CF6', 4, 3],
    [45, '设备维修', '🛠️', '#8B5CF6', 4, 4],
    // 5. 服饰个护
    [5, '服饰个护', '👗', '#EC4899', null, 4],
    [51, '服装鞋帽', '👕', '#EC4899', 5, 0],
    [52, '护肤化妆', '💄', '#EC4899', 5, 1],
    [53, '美发造型', '💇', '#EC4899', 5, 2],
    [54, '珠宝配饰', '💍', '#EC4899', 5, 3],
    [55, '日用个护', '🧴', '#EC4899', 5, 4],
    // 6. 医疗健康
    [6, '医疗健康', '🏥', '#14B8A6', null, 5],
    [61, '门诊就诊', '🩺', '#14B8A6', 6, 0],
    [62, '药品购买', '💊', '#14B8A6', 6, 1],
    [63, '体检检查', '🩻', '#14B8A6', 6, 2],
    [64, '牙科眼科', '🦷', '#14B8A6', 6, 3],
    [65, '住院护理', '🏨', '#14B8A6', 6, 4],
    // 7. 休闲娱乐
    [7, '休闲娱乐', '🎮', '#EAB308', null, 6],
    [71, '游戏影视', '🎬', '#EAB308', 7, 0],
    [72, '旅游度假', '🏖️', '#EAB308', 7, 1],
    [73, '运动健身', '🏋️', '#EAB308', 7, 2],
    [74, '演出展览', '🎨', '#EAB308', 7, 3],
    [75, '宠物花鸟', '🐱', '#EAB308', 7, 4],
    // 8. 学习教育
    [8, '学习教育', '📚', '#6366F1', null, 7],
    [81, '培训课程', '📖', '#6366F1', 8, 0],
    [82, '书籍文具', '📚', '#6366F1', 8, 1],
    [83, '考试报名', '📝', '#6366F1', 8, 2],
    [84, '网课会员', '💻', '#6366F1', 8, 3],
    [85, '留学教育', '🎓', '#6366F1', 8, 4],
    // 9. 人情社交
    [9, '人情社交', '💝', '#F43F5E', null, 8],
    [91, '送礼红包', '🧧', '#F43F5E', 9, 0],
    [92, '请客应酬', '🥂', '#F43F5E', 9, 1],
    [93, '婚丧嫁娶', '💒', '#F43F5E', 9, 2],
    [94, '慈善捐赠', '🎗️', '#F43F5E', 9, 3],
    [95, '社团活动', '🎉', '#F43F5E', 9, 4],
    // 10. 金融理财
    [10, '金融理财', '💰', '#D97706', null, 9],
    [101, '储蓄理财', '🏦', '#D97706', 10, 0],
    [102, '保险保费', '🛡️', '#D97706', 10, 1],
    [103, '贷款还款', '📋', '#D97706', 10, 2],
    [104, '手续利息', '🏧', '#D97706', 10, 3],
    [105, '其他金融', '🎲', '#D97706', 10, 4],
  ]

  const transaction = db.transaction(() => {
    for (const cat of categories) {
      insert.run(...cat)
    }
  })

  transaction()
}
