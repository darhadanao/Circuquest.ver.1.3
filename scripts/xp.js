// XP/Level/Day目標。保存キー: cq.stats / cq.settings
const STATS_KEY = 'cq.stats';
const SETTINGS_KEY = 'cq.settings';
const DAILY_GOAL = 100;     // 100XP/日
const STREAK_MIN_XP = 30;   // 30XPで連続日数維持

function loadStats(){
  try { return JSON.parse(localStorage.getItem(STATS_KEY) || '{"xp":0,"level":1,"streakDays":0,"todayXp":0,"lastActiveAt":0,"shields":0,"totalXp":0}'); }
  catch(e){ return {xp:0, level:1, streakDays:0, todayXp:0, lastActiveAt:0, shields:0, totalXp:0}; }
}
function saveStats(s){ localStorage.setItem(STATS_KEY, JSON.stringify(s)); }

function tickDaily(){
  const s = loadStats();
  const today = new Date(); today.setHours(0,0,0,0);
  const last = s.lastActiveAt ? new Date(s.lastActiveAt) : null;
  if (!last || last.getTime() < today.getTime()) {
    // 新しい日
    // 昨日が目標最低ライン達成でStreak+
    if (s.todayXp >= STREAK_MIN_XP) s.streakDays += 1;
    else {
      // 週1回のフリーズ（簡易）: shields>0で維持
      if (s.shields > 0) { s.shields -= 1; } else { s.streakDays = 0; }
    }
    s.todayXp = 0;
  }
  s.lastActiveAt = Date.now();
  saveStats(s);
}

function xpForLevelUp(level){ return 250 + 100 * (level-1); }

function getStats(){
  const s = loadStats();
  
  // 直近正答率の計算
  let recentAcc = null;
  try {
    const progress = JSON.parse(localStorage.getItem('cq.progress') || '{}');
    const stats = progress.stats || {};
    recentAcc = stats.accuracy || null;
  } catch (e) {
    recentAcc = null;
  }
  
  return { 
    ...s, 
    goalXp: DAILY_GOAL, 
    needForNext: xpForLevelUp(s.level),
    recentAcc: recentAcc,
    lastCat: localStorage.getItem('cq.lastCat'),
    lastLevel: localStorage.getItem('cq.lastLevel')
  };
}

function gainXP({ isCorrect, isDue, sessionCombo, completedDailyGoalBefore, finishedAllDue }) {
  const s = loadStats();
  let add = 0;
  if (isCorrect) {
    add += 10;            // 基本
    if (isDue) add += 2;  // Dueボーナス
    if (sessionCombo > 0 && sessionCombo % 5 === 0) add += 10; // 5連続ごと
  }
  // Due全消化ボーナス（その瞬間だけ）
  if (finishedAllDue) add += 15;

  // デイリー達成時ボーナス
  const before = s.todayXp;
  const after = before + add;
  if (before < DAILY_GOAL && after >= DAILY_GOAL) add += 20;

  s.todayXp += add;
  s.xp += add;
  s.totalXp = (s.totalXp || 0) + add;

  // レベルアップ（複数段階も対応）
  let leveledUp = false;
  while (s.xp >= xpForLevelUp(s.level)) {
    s.xp -= xpForLevelUp(s.level);
    s.level += 1;
    leveledUp = true;
  }
  s.lastActiveAt = Date.now();
  saveStats(s);
  return { added: add, leveledUp, level: s.level, todayXp: s.todayXp, goalXp: DAILY_GOAL };
}

// settings: categoryごとに保存するため（出題設定）
function loadSettings(){
  try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'); } catch(e){ return {}; }
}
function saveSettings(map){
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(map));
}

// グローバル関数として公開
window.tickDaily = tickDaily;
window.getStats = getStats;
window.gainXP = gainXP;
window.loadSettings = loadSettings;
window.saveSettings = saveSettings;
