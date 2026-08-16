const GAME_ID = "grammar-shooter";
const GAME_NAME = "Grammar Shooter";
const FIREBASE_CONFIG = Object.freeze({
  apiKey: "AIzaSyBRAmvgBasO2ozqJGKq9PTQxQ0jygVdClo",
  authDomain: "gamestracker-80629.firebaseapp.com",
  projectId: "gamestracker-80629",
  storageBucket: "gamestracker-80629.firebasestorage.app",
  messagingSenderId: "727334013407",
  appId: "1:727334013407:web:4249733fd604e91b139c6a"
});
const REPORTER_URL =
  "https://dobrynskihzhanna-cmyk.github.io/gamestracker/shared/v1/game-reporter.js?schema=topic-1";

const studentId = new URLSearchParams(window.location.search).get("student")?.trim() || "";
let currentAttempt = null;

if (!studentId) {
  console.info("Grammar Shooter: параметр student отсутствует — результат не будет отправлен.");
}

function createReporter() {
  if (!studentId) return Promise.resolve(null);

  return import(REPORTER_URL)
    .then(({ initializeGameReporter }) => initializeGameReporter({
      firebaseConfig: FIREBASE_CONFIG,
      gameId: GAME_ID,
      studentId
    }))
    .catch((error) => {
      console.error("Grammar Shooter: не удалось подключить Firebase reporter.", error);
      return null;
    });
}

function startAttempt(topic) {
  currentAttempt = {
    topic: String(topic || "").trim(),
    startedAt: performance.now(),
    reporterPromise: createReporter(),
    submissionPromise: null
  };
}

function finishAttempt({ correct, total, mistakes, percent, score }) {
  if (!studentId) {
    console.info("Grammar Shooter: результат не отправлен, потому что в URL нет параметра student.");
    return Promise.resolve(null);
  }
  if (!currentAttempt) {
    console.error("Grammar Shooter: попытка не была инициализирована.");
    return Promise.resolve(null);
  }
  if (currentAttempt.submissionPromise) return currentAttempt.submissionPromise;

  const duration = Math.max(0, Math.round((performance.now() - currentAttempt.startedAt) / 1000));
  const payload = {
    correctAnswers: correct,
    totalTasks: total,
    errors: mistakes,
    percentage: percent,
    durationSeconds: duration,
    completed: true,
    gameName: GAME_NAME,
    topic: currentAttempt.topic,
    correct,
    total,
    mistakes,
    percent,
    score,
    duration,
    status: "completed"
  };

  currentAttempt.submissionPromise = currentAttempt.reporterPromise
    .then((reporter) => {
      if (!reporter) throw new Error("Firebase reporter недоступен.");
      return reporter.submitGameResult(payload);
    })
    .then((savedResult) => {
      console.info(`Grammar Shooter: результат сохранён в gameResults/${savedResult.documentId}.`);
      return savedResult;
    })
    .catch((error) => {
      console.error("Grammar Shooter: результат не удалось сохранить в Firebase.", error);
      return null;
    });

  return currentAttempt.submissionPromise;
}

window.grammarShooterTracker = Object.freeze({
  studentId,
  gameId: GAME_ID,
  gameName: GAME_NAME,
  startAttempt,
  finishAttempt
});
