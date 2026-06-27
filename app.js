const MODES = {
  focus: { duration: 25 * 60, label: "Focus time", completeLabel: "Focus complete!" },
  break: { duration: 5 * 60, label: "Break time", completeLabel: "Break complete!" },
};

const RING_CIRCUMFERENCE = 2 * Math.PI * 108;
const STORAGE_KEY = "focus-desk-sessions";
const THEME_KEY = "focus-desk-theme";

const timeDisplay = document.getElementById("timeDisplay");
const modeLabel = document.getElementById("modeLabel");
const startBtn = document.getElementById("startBtn");
const resetBtn = document.getElementById("resetBtn");
const todayTotal = document.getElementById("todayTotal");
const sessionCount = document.getElementById("sessionCount");
const sessionList = document.getElementById("sessionList");
const themeToggle = document.getElementById("themeToggle");
const timerCard = document.querySelector(".timer-card");
const ringProgress = document.querySelector(".ring-progress");
const ringWrap = document.querySelector(".timer-ring-wrap");
const modeTabs = document.querySelectorAll(".mode-tab");

let currentMode = "focus";
let secondsLeft = MODES.focus.duration;
let totalSeconds = MODES.focus.duration;
let isRunning = false;
let intervalId = null;
let sessionStartTime = null;

function init() {
  loadTheme();
  loadSessions();
  updateDisplay();
  updateRing();
  bindEvents();
}

function bindEvents() {
  startBtn.addEventListener("click", toggleTimer);
  resetBtn.addEventListener("click", resetTimer);
  themeToggle.addEventListener("click", toggleTheme);

  modeTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      if (isRunning) return;
      setMode(tab.dataset.mode);
    });
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && isRunning) {
      updateDisplay();
      updateRing();
    }
  });
}

function setMode(mode) {
  currentMode = mode;
  secondsLeft = MODES[mode].duration;
  totalSeconds = MODES[mode].duration;

  modeTabs.forEach((tab) => {
    const active = tab.dataset.mode === mode;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", active);
  });

  timerCard.classList.toggle("break-mode", mode === "break");
  modeLabel.textContent = mode === "focus" ? "Ready to focus" : "Ready for a break";
  updateDisplay();
  updateRing();
}

function toggleTimer() {
  if (isRunning) {
    pauseTimer();
  } else {
    startTimer();
  }
}

function startTimer() {
  isRunning = true;
  sessionStartTime = sessionStartTime || Date.now();
  startBtn.textContent = "Pause";
  startBtn.classList.add("running");
  modeLabel.textContent = MODES[currentMode].label;

  intervalId = setInterval(tick, 1000);
}

function pauseTimer() {
  isRunning = false;
  clearInterval(intervalId);
  intervalId = null;
  startBtn.textContent = "Resume";
  startBtn.classList.remove("running");
  modeLabel.textContent = "Paused";
}

function resetTimer() {
  pauseTimer();
  sessionStartTime = null;
  secondsLeft = MODES[currentMode].duration;
  totalSeconds = MODES[currentMode].duration;
  startBtn.textContent = "Start";
  modeLabel.textContent = currentMode === "focus" ? "Ready to focus" : "Ready for a break";
  ringWrap.classList.remove("complete");
  updateDisplay();
  updateRing();
}

function tick() {
  if (secondsLeft <= 0) {
    completeSession();
    return;
  }

  secondsLeft--;
  updateDisplay();
  updateRing();
}

function completeSession() {
  pauseTimer();

  const elapsed = totalSeconds;
  logSession(currentMode, elapsed);
  playChime();
  ringWrap.classList.add("complete");

  modeLabel.textContent = MODES[currentMode].completeLabel;
  startBtn.textContent = "Start";
  sessionStartTime = null;

  setTimeout(() => ringWrap.classList.remove("complete"), 600);

  if (currentMode === "focus") {
    setTimeout(() => {
      if (!isRunning) setMode("break");
    }, 1500);
  } else {
    setTimeout(() => {
      if (!isRunning) setMode("focus");
    }, 1500);
  }
}

function updateDisplay() {
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  timeDisplay.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  document.title = `${timeDisplay.textContent} — Focus Desk`;
}

function updateRing() {
  const progress = secondsLeft / totalSeconds;
  const offset = RING_CIRCUMFERENCE * (1 - progress);
  ringProgress.style.strokeDashoffset = offset;
}

function logSession(type, durationSeconds) {
  const sessions = getSessions();
  sessions.unshift({
    id: Date.now(),
    type,
    duration: durationSeconds,
    completedAt: new Date().toISOString(),
  });

  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions.slice(0, 50)));
  renderSessions();
}

function getSessions() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function loadSessions() {
  renderSessions();
}

function renderSessions() {
  const sessions = getSessions();
  const today = new Date().toDateString();

  const todaySessions = sessions.filter(
    (s) => new Date(s.completedAt).toDateString() === today && s.type === "focus"
  );

  const totalMinutes = todaySessions.reduce((sum, s) => sum + Math.floor(s.duration / 60), 0);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;

  todayTotal.textContent = hours > 0 ? `${hours}h ${mins}m focused` : `${mins}m focused`;
  sessionCount.textContent = `${todaySessions.length} completed`;

  if (sessions.length === 0) {
    sessionList.innerHTML = '<li class="session-empty">No sessions yet — start your first focus block!</li>';
    return;
  }

  sessionList.innerHTML = sessions
    .slice(0, 10)
    .map((s) => {
      const date = new Date(s.completedAt);
      const timeStr = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const dur = Math.floor(s.duration / 60);
      const typeClass = s.type === "break" ? "break" : "";
      const typeLabel = s.type === "focus" ? "Focus" : "Break";

      return `<li class="session-item">
        <span class="session-type ${typeClass}">${typeLabel} · ${dur}m</span>
        <span class="session-time">${timeStr}</span>
      </li>`;
    })
    .join("");
}

function playChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const notes = [523.25, 659.25, 783.99];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = freq;
      osc.type = "sine";
      gain.gain.setValueAtTime(0.15, ctx.currentTime + i * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.15 + 0.4);
      osc.start(ctx.currentTime + i * 0.15);
      osc.stop(ctx.currentTime + i * 0.15 + 0.4);
    });
  } catch {
    // Audio not available — silently skip
  }
}

function loadTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = saved || (prefersDark ? "dark" : "light");
  document.documentElement.setAttribute("data-theme", theme === "dark" ? "dark" : "");
  themeToggle.querySelector(".theme-icon").textContent = theme === "dark" ? "☀" : "☾";
}

function toggleTheme() {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const next = isDark ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next === "dark" ? "dark" : "");
  localStorage.setItem(THEME_KEY, next);
  themeToggle.querySelector(".theme-icon").textContent = next === "dark" ? "☀" : "☾";
}

init();
