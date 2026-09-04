const ACTIVITY_ID = "grammar-shooter";
const GAME_NAME = "Grammar Shooter";
const API_BASE_URL = "https://dobrynskihzhanna-cmyk-neurostars-api-6709.twc1.net";
const REPORTER_URL =
  "https://dobrynskihzhanna-cmyk.github.io/gamestracker/shared/v1/game-reporter.js?schema=api-details-1";

const assignment = new URLSearchParams(window.location.search).get("assignment")?.trim() || "";
let currentAttempt = null;

function showTrackerMessage(message) {
  let status = document.querySelector("#game-tracker-status");
  if (!status) {
    status = document.createElement("p");
    status.id = "game-tracker-status";
    status.setAttribute("role", "status");
    Object.assign(status.style, {
      position: "fixed", zIndex: "1000", left: "50%", bottom: "12px", transform: "translateX(-50%)",
      maxWidth: "min(560px, calc(100% - 24px))", margin: "0", padding: "10px 14px", borderRadius: "12px",
      background: "#101a3e", color: "#f8f3dc", boxShadow: "0 6px 24px #0008",
      font: "600 13px/1.35 system-ui, sans-serif", textAlign: "center"
    });
    document.body.append(status);
  }
  status.textContent = message;
}

if (!assignment) {
  showTrackerMessage("Результат не будет отправлен: откройте игру по ссылке преподавателя.");
}

function createReporter() {
  if (!assignment) return Promise.resolve(null);

  return import(REPORTER_URL)
    .then(({ initializeGameReporter }) => initializeGameReporter({
      backend: "api",
      apiBaseUrl: API_BASE_URL,
      assignment,
      activityId: ACTIVITY_ID
    }))
    .catch((error) => {
      showTrackerMessage(error?.message || "Ссылка на задание недействительна. Попросите преподавателя прислать новую ссылку.");
      return null;
    });
}

function startAttempt(topic, missionId, missionTitle) {
  currentAttempt = {
    topic: String(topic || "").trim(),
    missionId: String(missionId || "").trim(),
    missionTitle: String(missionTitle || "").trim(),
    startedAt: performance.now(),
    reporterPromise: createReporter(),
    submissionPromise: null
  };
}

function finishAttempt({ correct, total, mistakes, percent, score }) {
  if (!assignment) return Promise.resolve(null);
  if (!currentAttempt) {
    showTrackerMessage("Результат не отправлен: игровая попытка не была запущена.");
    return Promise.resolve(null);
  }
  if (currentAttempt.submissionPromise) return currentAttempt.submissionPromise;

  const durationSeconds = Math.max(0, Math.round((performance.now() - currentAttempt.startedAt) / 1000));
  const payload = {
    correctAnswers: correct,
    totalTasks: total,
    errors: mistakes,
    percentage: percent,
    durationSeconds,
    completed: true,
    topic: currentAttempt.topic,
    details: {
      experience: ACTIVITY_ID,
      missionId: currentAttempt.missionId,
      missionTitle: currentAttempt.missionTitle,
      score,
      gameName: GAME_NAME
    }
  };

  currentAttempt.submissionPromise = currentAttempt.reporterPromise
    .then((reporter) => {
      if (!reporter) return null;
      return reporter.submitGameResult(payload);
    })
    .catch((error) => {
      showTrackerMessage(error?.message || "Не удалось отправить результат. Попробуйте ещё раз позже.");
      return null;
    });

  return currentAttempt.submissionPromise;
}

window.grammarShooterTracker = Object.freeze({
  activityId: ACTIVITY_ID,
  gameName: GAME_NAME,
  startAttempt,
  finishAttempt
});
