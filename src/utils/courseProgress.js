import { isStudyLanguage } from "../i18n/languages.js";

export const LEGACY_LEARNING_STORAGE_KEY = "english-word-trainer-learning-v1";
export const COURSE_PROGRESS_STORAGE_KEY = "english-word-trainer-learning-v2";

function isProgressRecord(value) {
  return Boolean(
    value &&
    typeof value === "object" &&
    value.version === 1 &&
    value.words &&
    typeof value.words === "object",
  );
}

function readStoredJson(key) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    console.warn(`Could not read ${key}:`, error);
    return null;
  }
}

/**
 * Reads progress for one course. Existing v1 progress is treated as English
 * only; it is never copied into Icelandic, German or French.
 */
export function readCourseProgress(language) {
  if (!isStudyLanguage(language)) return null;

  const current = readStoredJson(COURSE_PROGRESS_STORAGE_KEY);
  const courseProgress = current?.version === 2
    ? current.courses?.[language]
    : null;

  if (isProgressRecord(courseProgress)) return courseProgress;

  if (language === "en") {
    const legacy = readStoredJson(LEGACY_LEARNING_STORAGE_KEY);
    if (isProgressRecord(legacy)) return legacy;
  }

  return null;
}

/**
 * Writes one course while preserving every other course. The legacy English
 * record is copied forward on the first write and is intentionally not deleted,
 * allowing rollback to an older application build without data loss.
 */
export function writeCourseProgress(language, progress) {
  if (!isStudyLanguage(language) || !isProgressRecord(progress)) return;

  const current = readStoredJson(COURSE_PROGRESS_STORAGE_KEY);
  const courses = current?.version === 2 && current.courses &&
    typeof current.courses === "object"
    ? { ...current.courses }
    : {};

  if (!courses.en) {
    const legacyEnglish = readStoredJson(LEGACY_LEARNING_STORAGE_KEY);
    if (isProgressRecord(legacyEnglish)) courses.en = legacyEnglish;
  }

  courses[language] = progress;
  window.localStorage.setItem(COURSE_PROGRESS_STORAGE_KEY, JSON.stringify({
    version: 2,
    courses,
  }));
}
