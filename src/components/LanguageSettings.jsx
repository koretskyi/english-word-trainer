import { useEffect, useRef } from "react";
import { INTERFACE_LANGUAGES, STUDY_LANGUAGES } from "../i18n/languages.js";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { getCourse } from "../data/courses/registry.js";
import "./LanguageSettings.css";

function LanguageFlag({ code }) {
  return (
    <img
      className="language-picker-flag"
      src={`/flags/${code}.svg`}
      alt=""
      aria-hidden="true"
      width="22"
      height="16"
    />
  );
}

function LanguagePicker({ kind, title, languages, value, onChange, t, disabledUnavailable = false }) {
  const selected = languages.find((language) => language.code === value) || languages[0];
  const pickerRef = useRef(null);

  useEffect(() => {
    function closeOnOutsideClick(event) {
      const picker = pickerRef.current;
      if (picker?.open && !picker.contains(event.target)) {
        picker.open = false;
      }
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, []);

  return (
    <details ref={pickerRef} className={`language-picker language-picker-${kind}`}>
      <summary aria-label={`${selected.flag} ${title}: ${selected.nativeName}`} title={`${selected.flag} ${selected.nativeName}`}>
        <span className="language-picker-label">{title}</span>
        <span className="language-picker-current">
          <LanguageFlag code={selected.code} />
          <span>{selected.nativeName}</span>
          <span className="language-picker-chevron" aria-hidden="true">▾</span>
        </span>
      </summary>
      <div className="language-picker-menu">
        {languages.map((language) => {
          const unavailable = disabledUnavailable && getCourse(language.code).status !== "available";
          return (
            <button
              key={language.code}
              type="button"
              className={`language-picker-option${value === language.code ? " is-selected" : ""}`}
              disabled={unavailable}
              aria-current={value === language.code ? "true" : undefined}
              onClick={(event) => {
                onChange(language.code);
                const details = event.currentTarget.closest("details");
                if (details) details.open = false;
              }}
            >
              <LanguageFlag code={language.code} />
              <span className="language-picker-name">{language.nativeName}</span>
              {unavailable && <span className="language-picker-soon">{t("language.comingSoon")}</span>}
              {value === language.code && <span className="language-picker-check" aria-hidden="true">✓</span>}
            </button>
          );
        })}
      </div>
    </details>
  );
}

export default function LanguageSettings() {
  const {
    interfaceLanguage,
    studyLanguage,
    setInterfaceLanguage,
    setStudyLanguage,
    t,
  } = useLanguage();

  return (
    <div className="language-settings" aria-label={t("language.settings")}>
      <LanguagePicker
        kind="interface"
        title={t("language.interfaceShort")}
        t={t}
        languages={INTERFACE_LANGUAGES}
        value={interfaceLanguage}
        onChange={setInterfaceLanguage}
      />
      <LanguagePicker
        kind="study"
        title={t("language.studyShort")}
        t={t}
        languages={STUDY_LANGUAGES}
        value={studyLanguage}
        onChange={setStudyLanguage}
        disabledUnavailable
      />
    </div>
  );
}
