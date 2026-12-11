import { STUDY_LANGUAGES, isStudyLanguage } from "../../i18n/languages.js";

// A course is marked available only when its real learning content is present.
// Do not enable a language merely because its selector or translations exist.
export const COURSE_REGISTRY = {
  en: { language: "en", status: "available" },
  is: { language: "is", status: "available" },
  de: { language: "de", status: "available" },
  fr: { language: "fr", status: "available" },
};

export function getCourse(language) {
  if (!isStudyLanguage(language)) return COURSE_REGISTRY.en;
  return COURSE_REGISTRY[language];
}

export function getAvailableStudyLanguages() {
  return STUDY_LANGUAGES.filter(
    ({ code }) => COURSE_REGISTRY[code]?.status === "available",
  );
}
