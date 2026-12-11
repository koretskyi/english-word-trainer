export const COURSE_LEVELS = ["A1", "A2", "B1", "B2", "C1"];
export const COURSE_LANGUAGE_CODES = ["en", "is", "de", "fr"];
export const TRANSLATION_LANGUAGE_CODES = ["ru", "uk", "en", "is", "de", "fr"];

/**
 * Shared course-card shape. Language-specific morphology stays optional because
 * nouns, verbs and other word classes need different metadata.
 */
export function isCourseCard(value) {
  return Boolean(
    value &&
    typeof value === "object" &&
    typeof value.id === "string" &&
    value.id.trim() &&
    COURSE_LANGUAGE_CODES.includes(value.language) &&
    COURSE_LEVELS.includes(value.level) &&
    typeof value.lemma === "string" &&
    value.lemma.trim() &&
    value.task &&
    typeof value.task.template === "string" &&
    typeof value.task.answer === "string" &&
    Array.isArray(value.task.acceptedAnswers) &&
    value.task.acceptedAnswers.includes(value.task.answer) &&
    value.translations &&
    typeof value.translations === "object"
  );
}
