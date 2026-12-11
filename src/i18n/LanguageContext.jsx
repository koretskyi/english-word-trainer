import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  detectBrowserInterfaceLanguage,
  isInterfaceLanguage,
  isStudyLanguage,
} from "./languages.js";
import { translate } from "./messages.js";

const PREFERENCES_KEY = "english-word-trainer-language-preferences-v1";
const LanguageContext = createContext(null);

function readInitialPreferences() {
  const defaults = { interfaceLanguage: "ru", studyLanguage: "en" };

  if (typeof window === "undefined") return defaults;

  try {
    const saved = window.localStorage.getItem(PREFERENCES_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        interfaceLanguage: isInterfaceLanguage(parsed?.interfaceLanguage)
          ? parsed.interfaceLanguage
          : defaults.interfaceLanguage,
        studyLanguage: isStudyLanguage(parsed?.studyLanguage)
          ? parsed.studyLanguage
          : defaults.studyLanguage,
      };
    }

    // Existing installations keep their current Russian interface.
    // Fresh installations use the browser language when it is supported.
    const isExistingInstallation = [
      "english-word-trainer-v1",
      "english-word-trainer-learning-v1",
      "english-word-trainer-video-library-v1",
    ].some((key) => window.localStorage.getItem(key) !== null);

    return {
      interfaceLanguage: isExistingInstallation
        ? "ru"
        : detectBrowserInterfaceLanguage(),
      studyLanguage: "en",
    };
  } catch (error) {
    console.warn("Could not read language preferences:", error);
    return defaults;
  }
}

export function LanguageProvider({ children }) {
  const [preferences, setPreferences] = useState(readInitialPreferences);

  useEffect(() => {
    try {
      window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
    } catch (error) {
      console.warn("Could not save language preferences:", error);
    }
  }, [preferences]);

  const setInterfaceLanguage = useCallback((language) => {
    if (!isInterfaceLanguage(language)) return;
    setPreferences((current) => (
      current.interfaceLanguage === language
        ? current
        : { ...current, interfaceLanguage: language }
    ));
  }, []);

  const setStudyLanguage = useCallback((language) => {
    if (!isStudyLanguage(language)) return;
    setPreferences((current) => (
      current.studyLanguage === language
        ? current
        : { ...current, studyLanguage: language }
    ));
  }, []);

  const t = useCallback(
    (key) => translate(preferences.interfaceLanguage, key),
    [preferences.interfaceLanguage],
  );

  const value = useMemo(() => ({
    ...preferences,
    setInterfaceLanguage,
    setStudyLanguage,
    t,
  }), [preferences, setInterfaceLanguage, setStudyLanguage, t]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used inside LanguageProvider.");
  }
  return context;
}
