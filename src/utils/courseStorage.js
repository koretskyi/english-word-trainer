/**
 * Storage is partitioned by the language being studied, not by the UI language.
 * English keeps the historical keys so existing installations retain their data.
 */
export function courseStorageKey(baseKey, language = "en") {
  if (language === "en") return baseKey;
  const safeLanguage = /^[a-z]{2}$/.test(String(language)) ? language : "en";
  return `${baseKey}::course:${safeLanguage}`;
}
