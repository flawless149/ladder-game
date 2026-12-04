const SVG_NS = "http://www.w3.org/2000/svg";
const COLORS = ["#e74c3c", "#3498db", "#2ecc71", "#f39c12", "#9b59b6", "#1abc9c",
  "#e67e22", "#34495e", "#e84393", "#00b894", "#6c5ce7", "#fdcb6e"];

const countInput = document.getElementById("count");
const makeBtn = document.getElementById("make-inputs");
const form = document.getElementById("player-form");
const inputList = document.getElementById("input-list");
const errorEl = document.getElementById("error");
const gameSection = document.getElementById("game");
const svg = document.getElementById("ladder");
const revealBtn = document.getElementById("reveal");
const resetBtn = document.getElementById("reset");
const modal = document.getElementById("modal");
const closeModalBtn = document.getElementById("close-modal");
const resultBody = document.querySelector("#result-table tbody");

let ladderData = null;
let sound = null;

// 1. 입력칸 생성
makeBtn.addEventListener("click", () => {
  const n = parseInt(countInput.value, 10);
  errorEl.textContent = "";
  if (!(n >= 2 && n <= 20)) {
    errorEl.textContent = "인원수는 2~20명 사이로 입력해주세요.";
    form.classList.add("hidden");
    return;
  }
  inputList.innerHTML = "";
  for (let i = 0; i < n; i++) {
    const row = document.createElement("div");
    row.className = "player-input";
    row.innerHTML = `
      <span class="idx">${i + 1}</span>
      <input type="text" class="name" placeholder="이름 ${i + 1}" maxlength="10">
      <input type="text" class="result-input" placeholder="결과 ${i + 1} (예: 당첨)" maxlength="20">`;
    inputList.appendChild(row);
  }
  form.classList.remove("hidden");
});

// 2. 사다리 생성 요청
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  errorEl.textContent = "";
  const names = [...document.querySelectorAll(".name")].map((el) => el.value.trim());
  const results = [...document.querySelectorAll(".result-input")].map((el) => el.value.trim());

  if (names.some((n) => !n)) {
    errorEl.textContent = "모든 참여자 이름을 입력해주세요.";
    return;
  }

  try {
    const res = await fetch("/api/ladder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ names, results }),
    });
    const data = await res.json();
    if (!res.ok) {
      errorEl.textContent = data.error || "오류가 발생했습니다.";
      return;
    }
    ladderData = data;
    drawLadder(data);
    gameSection.classList.remove("hidden");
    gameSection.scrollIntoView({ behavior: "smooth" });
  } catch (err) {
    errorEl.textContent = "서버와 통신할 수 없습니다.";
  }
});

// 3. 사다리 그리기
function drawLadder(data) {
  const n = data.players.length;
  const colGap = 90;
  const top = 60;
  const rowGap = 26;
  const margin = 40;
  const width = margin * 2 + (n - 1) * colGap;
  const height = top + data.rows * rowGap + 80;

  const colX = (i) => margin + i * colGap;
  const rowY = (r) => top + (r + 1) * rowGap;

  svg.innerHTML = "";
  svg.setAttribute("width", width);
  svg.setAttribute("height", height);
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

  // 세로선
  for (let i = 0; i < n; i++) {
    addEl("line", { x1: colX(i), y1: top, x2: colX(i), y2: height - 60, class: "line" });
    addText(colX(i), top - 20, data.players[i].name, "name");
    addText(colX(i), height - 30, data.results[i] || "", "result");
  }

  // 가로선
  data.bars.forEach((cols, r) => {
    cols.forEach((i) => {
      addEl("line", { x1: colX(i), y1: rowY(r), x2: colX(i + 1), y2: rowY(r), class: "line" });
    });
  });

  // 경로 그룹(애니메이션용)
  ladderData.routeEls = [];
  data.players.forEach((p, idx) => {
    const points = p.path.map((col, r) => {
      const y = r === 0 ? top : rowY(r - 1);
      return `${colX(col)},${y}`;
    });
    points.push(`${colX(p.end)},${height - 60}`);
    const path = addEl("polyline", {
      points: points.join(" "),
      class: "route",
      stroke: COLORS[idx % COLORS.length],
    });
    path.style.display = "none";
    ladderData.routeEls.push(path);
  });
}

function addEl(tag, attrs) {
  const el = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  svg.appendChild(el);
  return el;
}

function addText(x, y, text, cls) {
  const t = addEl("text", { x, y, class: cls });
  t.textContent = text;
  return t;
}

// 4. 결과 공개: 모든 경로를 동시에 애니메이션
revealBtn.addEventListener("click", () => {
  if (!ladderData) return;
  revealBtn.disabled = true;
  startSound();

  ladderData.routeEls.forEach((el) => {
    el.style.display = "";
    const len = el.getTotalLength();
    el.style.strokeDasharray = len;
    el.style.strokeDashoffset = len;
    el.getBoundingClientRect();
    el.style.transition = "stroke-dashoffset 2.5s ease-in-out";
    el.style.strokeDashoffset = 0;
  });

  setTimeout(showResult, 2600);
});

// 5. 최종 결과 팝업 + 축하 효과
function showResult() {
  resultBody.innerHTML = "";
  ladderData.players.forEach((p) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${escapeHtml(p.name)}</td><td class="final">${escapeHtml(p.result)}</td>`;
    resultBody.appendChild(tr);
  });
  modal.classList.remove("hidden");
  playFanfare();
  startConfetti();
}

closeModalBtn.addEventListener("click", () => {
  modal.classList.add("hidden");
  stopConfetti();
  revealBtn.disabled = false;
});

resetBtn.addEventListener("click", () => {
  ladderData = null;
  svg.innerHTML = "";
  gameSection.classList.add("hidden");
  revealBtn.disabled = false;
});

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[c]);
}

// 6. 효과음 (Web Audio API로 생성, 외부 파일 불필요)
function getAudioCtx() {
  if (!sound) sound = new (window.AudioContext || window.webkitAudioContext)();
  return sound;
}

function tone(freq, start, dur, type = "square", vol = 0.15) {
  const ctx = getAudioCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(vol, ctx.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + dur);
}

function startSound() {
  // 두루마리 굴러가는 느낌의 짧은 틱 사운드
  for (let i = 0; i < 12; i++) tone(600 + i * 40, i * 0.2, 0.08, "triangle", 0.1);
}

function playFanfare() {
  // 팡파레: C-E-G-C 상승 멜로디 + 화음
  const notes = [523, 659, 784, 1047];
  notes.forEach((f, i) => {
    tone(f, i * 0.15, 0.3, "square", 0.12);
    tone(f / 2, i * 0.15, 0.3, "triangle", 0.12);
  });
  tone(1047, 0.7, 0.9, "square", 0.14);
  tone(784, 0.7, 0.9, "triangle", 0.1);
}

// 7. 폭죽(컨페티) 애니메이션
const canvas = document.getElementById("confetti");
const ctx2d = canvas.getContext("2d");
let particles = [];
let animId = null;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function startConfetti() {
  particles = [];
  for (let i = 0; i < 200; i++) {
    particles.push({
      x: canvas.width / 2,
      y: canvas.height / 2,
      vx: (Math.random() - 0.5) * 16,
      vy: (Math.random() - 0.8) * 18,
      size: 6 + Math.random() * 6,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
    });
  }
  cancelAnimationFrame(animId);
  animate();
}

function animate() {
  ctx2d.clearRect(0, 0, canvas.width, canvas.height);
  particles.forEach((p) => {
    p.vy += 0.35; // 중력
    p.x += p.vx;
    p.y += p.vy;
    p.rot += p.vr;
    ctx2d.save();
    ctx2d.translate(p.x, p.y);
    ctx2d.rotate(p.rot);
    ctx2d.fillStyle = p.color;
    ctx2d.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    ctx2d.restore();
  });
  particles = particles.filter((p) => p.y < canvas.height + 20);
  if (particles.length > 0) animId = requestAnimationFrame(animate);
}

function stopConfetti() {
  cancelAnimationFrame(animId);
  particles = [];
  ctx2d.clearRect(0, 0, canvas.width, canvas.height);
}
