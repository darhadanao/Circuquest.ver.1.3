// scripts/parseQuestions.js
// Node ≥16 想定。content/marketing_beginner.txt を JSON に変換して assets/data/marketing_questions.json を生成。
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', 'content', 'marketing_beginner.txt');
const OUT = path.join(__dirname, '..', 'assets', 'data', 'marketing_questions.json');

const raw = fs.readFileSync(SRC, 'utf8');

// 質問ブロックごとに分割
const blocks = raw
  .split(/\n(?=質問\d+\s*:)/g)   // 「質問n:」で始まる行の直前で分割
  .map(s => s.trim())
  .filter(Boolean);

const beginner = [];
const abc = ['A','B','C','D'];

blocks.forEach((b, i) => {
  // タイトル
  const qMatch = b.match(/質問\d+\s*:\s*(.+?)\s*\n/);
  if (!qMatch) return;
  const question = qMatch[1].trim();

  // 選択肢
  const opts = [];
  const optRegex = /[•\-\u2022]\s*([ABCD])\.\s*(.+)/g; // 「• A. テキスト」
  let m; 
  while ((m = optRegex.exec(b)) !== null) {
    const label = m[1];
    const text = m[2].trim();
    // インラインの余計な空白・記号を軽く整形
    opts[abc.indexOf(label)] = text.replace(/\s+/g,' ').trim();
  }
  if (opts.length !== 4 || opts.some(v => !v)) {
    // バレットの種類が違う場合の保険（「• A.」でなくても拾えるように）
    const alt = [...b.matchAll(/(?:^|\n)\s*[•\-\u2022]?\s*A\.\s*(.+)\n.*?B\.\s*(.+)\n.*?C\.\s*(.+)\n.*?D\.\s*(.+)/s)];
    if (alt[0]) {
      opts[0] = alt[0][1].trim();
      opts[1] = alt[0][2].trim();
      opts[2] = alt[0][3].trim();
      opts[3] = alt[0][4].trim();
    }
  }

  // 正解
  const corMatch = b.match(/正解\s*:\s*([ABCD])/);
  const correctLetter = corMatch ? corMatch[1] : 'A';
  const answerIndex = Math.max(0, abc.indexOf(correctLetter));

  // 解説
  const expMatch = b.match(/解説\s*:\s*([\s\S]+)/);
  const explanation = expMatch ? expMatch[1].trim().replace(/\n+/g,' ') : '';

  // ID
  const id = `m-b-${String(i+1).padStart(2,'0')}`;

  beginner.push({
    id,
    question,
    options: opts,
    answerIndex,
    correct: correctLetter,
    explanation
  });
});

// 既存ファイルがあればマージ（beginner を置換、intermediate/advanced は温存）
let base = { category: "marketing", levels: { beginner: [], intermediate: [], advanced: [] } };
if (fs.existsSync(OUT)) {
  try {
    const old = JSON.parse(fs.readFileSync(OUT, 'utf8'));
    base = {
      category: "marketing",
      levels: {
        beginner,
        intermediate: (old.levels && old.levels.intermediate) || [],
        advanced: (old.levels && old.levels.advanced) || []
      }
    };
  } catch {
    base.levels.beginner = beginner;
  }
} else {
  base.levels.beginner = beginner;
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(base, null, 2), 'utf8');
console.log(`OK: ${beginner.length}問を書き出し → ${path.relative(process.cwd(), OUT)}`);
