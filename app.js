const MODE_META = {
  focus: { label: "Focus time", completeLabel: "Focus complete!" },
  break: { label: "Break time", completeLabel: "Break complete!" },
};

const RING_CIRCUMFERENCE = 2 * Math.PI * 108;

const timeDisplay = document.getElementById("timeDisplay");
const modeLabel = document.getElementById("modeLabel");
const startBtn = document.getElementById("startBtn");
const resetBtn = document.getElementById("resetBtn");
const todayTotal = document.getElementById("todayTotal");
const sessionCount = document.getElementById("sessionCount");
const sessionList = document.getElementById("sessionList");
const themeToggle = document.getElementById("themeToggle");
const settingsToggle = document.getElementById("settingsToggle");
const settingsPanel = document.getElementById("settingsPanel");
const settingsBackdrop = document.getElementById("settingsBackdrop");
const settingsForm = document.getElementById("settingsForm");
const taskLabelInput = document.getElementById("taskLabel");
const timerCard = document.querySelector(".timer-card");
const ringProgress = document.querySelector(".ring-progress");
const ringWrap = document.querySelector(".timer-ring-wrap");
const modeTabs = document.querySelectorAll(".mode-tab");

let currentMode = "focus";
let secondsLeft = getModeDurationSeconds("focus");
let totalSeconds = secondsLeft;
let isRunning = false;
let intervalId = null;
let endAt = null;

function init() {
  const theme = loadTheme();
  themeToggle.querySelector(".theme-icon").textContent = theme === "dark" ? "☀" : "☾";

  populateSettingsForm();
  renderSessions();
  setMode("focus");
  bindEvents();
}

function bindEvents() {
  startBtn.addEventListener("click", toggleTimer);
  resetBtn.addEventListener("click", resetTimer);
  themeToggle.addEventListener("click", toggleTheme);
  settingsToggle.addEventListener("click", openSettings);
  settingsBackdrop.addEventListener("click", closeSettings);
  settingsForm.addEventListener("submit", saveSettingsForm);

  document.getElementById("settingsClose").addEventListener("click", closeSettings);

  modeTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      if (isRunning) return;
      setMode(tab.dataset.mode);
    });
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && isRunning && endAt) {
      syncFromEndAt();
      updateDisplay();
      updateRing();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && settingsPanel.classList.contains("open")) {
      closeSettings();
    }
  });
}

function setMode(mode) {
  currentMode = mode;
  totalSeconds = getModeDurationSeconds(mode);
  secondsLeft = totalSeconds;
  endAt = null;

  modeTabs.forEach((tab) => {
    const active = tab.dataset.mode === mode;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", active);
  });

  timerCard.classList.toggle("break-mode", mode === "break");
  taskLabelInput.closest(".task-field").classList.toggle("hidden", mode === "break");

  if (!isRunning) {
    modeLabel.textContent = mode === "focus" ? "Ready to focus" : "Ready for a break";
  }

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

async function startTimer() {
  if (currentMode === "focus" && getSettings().notifications) {
    await requestNotificationPermission();
  }

  isRunning = true;
  endAt = Date.now() + secondsLeft * 1000;
  startBtn.textContent = "Pause";
  startBtn.classList.add("running");
  modeLabel.textContent = MODE_META[currentMode].label;
  taskLabelInput.disabled = true;

  intervalId = setInterval(tick, 250);
}

function pauseTimer() {
  isRunning = false;
  clearInterval(intervalId);
  intervalId = null;
  syncFromEndAt();
  endAt = null;
  startBtn.textContent = "Resume";
  startBtn.classList.remove("running");
  modeLabel.textContent = "Paused";
  taskLabelInput.disabled = false;
}

function resetTimer() {
  const wasRunning = isRunning;
  if (wasRunning) pauseTimer();

  endAt = null;
  totalSeconds = getModeDurationSeconds(currentMode);
  secondsLeft = totalSeconds;
  startBtn.textContent = "Start";
  modeLabel.textContent = currentMode === "focus" ? "Ready to focus" : "Ready for a break";
  ringWrap.classList.remove("complete");
  taskLabelInput.disabled = false;
  updateDisplay();
  updateRing();
}

function syncFromEndAt() {
  if (endAt) {
    secondsLeft = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
  }
}

function tick() {
  syncFromEndAt();

  if (secondsLeft <= 0) {
    completeSession();
    return;
  }

  updateDisplay();
  updateRing();
}

function completeSession() {
  pauseTimer();

  const elapsed = totalSeconds;
  const label = taskLabelInput.value.trim();

  if (currentMode === "focus") {
    logSession("focus", elapsed, label);
    renderSessions();
  } else {
    logSession("break", elapsed);
    renderSessions();
  }

  playChime();
  notifySessionComplete(currentMode, label);
  ringWrap.classList.add("complete");

  modeLabel.textContent = MODE_META[currentMode].completeLabel;
  startBtn.textContent = "Start";
  taskLabelInput.disabled = false;

  setTimeout(() => ringWrap.classList.remove("complete"), 600);

  const settings = getSettings();

  if (currentMode === "focus") {
    setTimeout(() => {
      if (isRunning) return;
      setMode("break");
      if (settings.autoStartBreak) startTimer();
    }, 1500);
  } else {
    setTimeout(() => {
      if (isRunning) return;
      setMode("focus");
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
  const progress = totalSeconds > 0 ? secondsLeft / totalSeconds : 0;
  const offset = RING_CIRCUMFERENCE * (1 - progress);
  ringProgress.style.strokeDashoffset = offset;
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
      const labelPart = s.label ? ` · ${escapeHtml(s.label)}` : "";

      return `<li class="session-item">
        <span class="session-type ${typeClass}">${typeLabel} · ${dur}m${labelPart}</span>
        <span class="session-time">${timeStr}</span>
      </li>`;
    })
    .join("");
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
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
    // Audio not available
  }
}

function toggleTheme() {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const next = isDark ? "light" : "dark";
  saveTheme(next);
  themeToggle.querySelector(".theme-icon").textContent = next === "dark" ? "☀" : "☾";
}

function openSettings() {
  if (isRunning) return;
  populateSettingsForm();
  settingsPanel.classList.add("open");
  settingsBackdrop.classList.add("open");
  settingsPanel.setAttribute("aria-hidden", "false");
  settingsBackdrop.setAttribute("aria-hidden", "false");
  document.body.classList.add("settings-open");
}

function closeSettings() {
  settingsPanel.classList.remove("open");
  settingsBackdrop.classList.remove("open");
  settingsPanel.setAttribute("aria-hidden", "true");
  settingsBackdrop.setAttribute("aria-hidden", "true");
  document.body.classList.remove("settings-open");
}

function populateSettingsForm() {
  const settings = getSettings();
  document.getElementById("focusMinutes").value = settings.focusMinutes;
  document.getElementById("breakMinutes").value = settings.breakMinutes;
  document.getElementById("autoStartBreak").checked = settings.autoStartBreak;
  document.getElementById("notificationsEnabled").checked = settings.notifications;

  updateNotificationHint();
}

function updateNotificationHint() {
  const hint = document.getElementById("notificationHint");
  const perm = notificationPermission();

  if (perm === "unsupported") {
    hint.textContent = "Notifications not supported in this browser.";
  } else if (perm === "denied") {
    hint.textContent = "Permission denied — enable in browser settings.";
  } else if (perm === "granted") {
    hint.textContent = "Notifications enabled.";
  } else {
    hint.textContent = "Permission requested when you start a focus block.";
  }
}

async function saveSettingsForm(e) {
  e.preventDefault();

  const focusMinutes = clamp(Number(document.getElementById("focusMinutes").value), 1, 120);
  const breakMinutes = clamp(Number(document.getElementById("breakMinutes").value), 1, 60);
  const autoStartBreak = document.getElementById("autoStartBreak").checked;
  const notifications = document.getElementById("notificationsEnabled").checked;

  if (notifications) {
    await requestNotificationPermission();
  }

  saveSettings({ focusMinutes, breakMinutes, autoStartBreak, notifications });
  updateNotificationHint();

  if (!isRunning) {
    setMode(currentMode);
  }

  closeSettings();
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value || min));
}

init();
