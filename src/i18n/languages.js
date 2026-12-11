export const INTERFACE_LANGUAGES = [
  { code: "ru", name: "Русский", nativeName: "Русский" },
  { code: "uk", name: "Українська", nativeName: "Українська" },
  { code: "en", name: "English", nativeName: "English" },
  { code: "is", name: "Icelandic", nativeName: "Íslenska" },
  { code: "de", name: "German", nativeName: "Deutsch" },
  { code: "fr", name: "French", nativeName: "Français" },
];

export const STUDY_LANGUAGES = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "is", name: "Icelandic", nativeName: "Íslenska" },
  { code: "de", name: "German", nativeName: "Deutsch" },
  { code: "fr", name: "French", nativeName: "Français" },
];

const interfaceLanguageCodes = new Set(INTERFACE_LANGUAGES.map(({ code }) => code));
const studyLanguageCodes = new Set(STUDY_LANGUAGES.map(({ code }) => code));

export function isInterfaceLanguage(value) {
  return typeof value === "string" && interfaceLanguageCodes.has(value);
}

export function isStudyLanguage(value) {
  return typeof value === "string" && studyLanguageCodes.has(value);
}

export function detectBrowserInterfaceLanguage() {
  if (typeof navigator === "undefined") return "en";

  const candidates = [
    ...(Array.isArray(navigator.languages) ? navigator.languages : []),
    navigator.language,
  ];

  for (const candidate of candidates) {
    const baseCode = String(candidate || "").toLowerCase().split(/[-_]/)[0];
    if (isInterfaceLanguage(baseCode)) return baseCode;
  }

  return "en";
}
