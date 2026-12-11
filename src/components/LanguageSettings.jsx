import { INTERFACE_LANGUAGES, STUDY_LANGUAGES } from "../i18n/languages.js";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { getCourse } from "../data/courses/registry.js";
import "./LanguageSettings.css";

export default function LanguageSettings() {
  const {
    interfaceLanguage,
    studyLanguage,
    setInterfaceLanguage,
    setStudyLanguage,
    t,
  } = useLanguage();

  return (
    <details className="language-settings">
      <summary aria-label={t("language.settings")}>
        <span aria-hidden="true">文</span>
        <span>{interfaceLanguage.toUpperCase()} · {studyLanguage.toUpperCase()}</span>
      </summary>
      <div className="language-settings-panel">
        <label>
          <span>{t("language.interface")}</span>
          <select
            value={interfaceLanguage}
            onChange={(event) => setInterfaceLanguage(event.target.value)}
          >
            {INTERFACE_LANGUAGES.map((language) => (
              <option key={language.code} value={language.code}>
                {language.nativeName}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>{t("language.study")}</span>
          <select
            value={studyLanguage}
            onChange={(event) => setStudyLanguage(event.target.value)}
          >
            {STUDY_LANGUAGES.map((language) => (
              <option
                key={language.code}
                value={language.code}
                disabled={getCourse(language.code).status !== "available"}
              >
                {language.nativeName}
                {getCourse(language.code).status !== "available" ? " — скоро" : ""}
              </option>
            ))}
          </select>
        </label>
        <p>{t("language.interfaceProgress")}</p>
        {getCourse(studyLanguage).status !== "available" && (
          <p role="status">{t("language.studyUnavailable")}</p>
        )}
        {getCourse(studyLanguage).status === "available" && studyLanguage === "en" && (
          <p>{t("language.englishOnlyForNow")}</p>
        )}
      </div>
    </details>
  );
}
