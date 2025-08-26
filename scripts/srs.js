// SRS: SM-2簡易版（正解/不正解のみ）
// 保存キー: cq.srs
const SRS_KEY = 'cq.srs';

function loadSrs() {
  try { return JSON.parse(localStorage.getItem(SRS_KEY) || '{}'); } catch(e){ return {}; }
}
function saveSrs(s) { localStorage.setItem(SRS_KEY, JSON.stringify(s)); }

function k(cat, level, id){ return `${cat}|${level}|${id}`; }

export function getDueCount(cat, level){
  const s = loadSrs();
  const now = Date.now();
  return Object.entries(s).filter(([key, v]) => key.startsWith(`${cat}|${level}|`) && v.dueAt <= now).length;
}

// 出題キューを作る：Due優先 → 新規 → 直近失敗（fallback）
export function makeQueue({cat, level, pool, mode='normal', take=10}) {
  const s = loadSrs();
  const now = Date.now();

  const due = [];
  const newOnes = [];
  const wrongRecent = [];

  for (const q of pool) {
    const key = k(cat, level, q.id);
    const st = s[key];
    if (!st) { newOnes.push(q); continue; }
    if (st.dueAt <= now) due.push(q);
    else if (st.lastResult === 'wrong') wrongRecent.push(q);
  }

  let list = [];
  if (mode === 'review') {
    // 間違いのみ（Due or wrongRecent）。足りなければDue→wrongRecent→newの順に補完
    list = [...due, ...wrongRecent];
    if (list.length < take) {
      const extra = [...newOnes, ...pool.filter(q => !list.includes(q) && !due.includes(q) && !wrongRecent.includes(q))];
      list = list.concat(extra);
    }
  } else {
    list = [...due, ...newOnes, ...wrongRecent];
    if (list.length < take) {
      const rest = pool.filter(q => !list.includes(q));
      list = list.concat(rest);
    }
  }
  // シャッフルして先頭take件
  for (let i=list.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [list[i],list[j]]=[list[j],list[i]]; }
  return list.slice(0, Math.min(take, list.length));
}

// 採点結果で次回期日を更新
export function grade({cat, level, id, correct}) {
  const s = loadSrs();
  const key = k(cat, level, id);
  const now = Date.now();
  let st = s[key] || { interval: 0, ease: 2.5, dueAt: 0, reps: 0, streak: 0, lastResult: 'new' };

  if (correct) {
    st.reps += 1;
    st.streak += 1;
    st.ease = Math.min(3.0, st.ease + 0.15);
    if (st.interval <= 0) st.interval = 0.0069; // ≒10分
    else if (st.interval < 1) st.interval = 1;  // 1日
    else st.interval = Math.max(1, Math.round(st.interval * st.ease));
    st.dueAt = now + st.interval * 24 * 60 * 60 * 1000;
    st.lastResult = 'correct';
  } else {
    st.reps = 0;
    st.streak = 0;
    st.ease = Math.max(1.3, st.ease - 0.2);
    st.interval = 0.5; // 12h
    st.dueAt = now + st.interval * 24 * 60 * 60 * 1000;
    st.lastResult = 'wrong';
  }
  s[key] = st;
  saveSrs(s);
  return st;
}
