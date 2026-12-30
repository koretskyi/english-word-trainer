import { useEffect, useRef, useState } from "react";
import { playLetterEffect } from "../utils/letterEffects.js";
import { useLanguage } from "../i18n/LanguageContext.jsx";

// Known English syllable boundaries used only for visual wrapping.
// Unlisted words retain the existing character-by-character wrapping.
const WORD_SYLLABLES = {
  consequences: ["con", "se", "quen", "ces"],
};

export function createWordGapOpenedPositions(word) {
  const letters = [...word];
  const count = Math.floor(letters.length / 3);
  const positions = letters.map((_, index) => index);

  for (let i = positions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }

  return positions.slice(0, count);
}

function getVisualLetterGroups(word) {
  const letters = [...word];
  const syllables = WORD_SYLLABLES[String(word || "").toLocaleLowerCase()];
  if (!syllables || syllables.join("") !== String(word || "").toLocaleLowerCase()) {
    return letters.map((letter, index) => [{ letter, index }]);
  }

  let position = 0;
  return syllables.map((syllable) => [...syllable].map((letter) => ({
    letter: letters[position],
    index: position++,
  })));
}

function WordGap({ sentence, value, onChange, disabled, containerRef, showMistakes = false, autoFocus = true, firstInputRef, lastInputRef, nextInputRef, previousWordValue, previousWordOnChange, previousWordLastInputRef, openedPositions, revealAll = false, soundEnabled = true, rejectCyrillic = false, onInvalidInput }) {
  const { t } = useLanguage();
  const letters = [...sentence.word];
  const visualLetterGroups = getVisualLetterGroups(sentence.word);
  // Открываем одну случайную букву на каждые полные 3 буквы слова.
  // Выбор фиксируется на время показа карточки и меняется при переходе к новой.
  const [localOpened] = useState(() => new Set(createWordGapOpenedPositions(sentence.word)));
  const opened = openedPositions ? new Set(openedPositions) : localOpened;
  const inputRefs = useRef([]);
  const wordGapContainerRef = useRef(null);
  const [isWrapped, setIsWrapped] = useState(false);
  const [shakingIndex, setShakingIndex] = useState(-1);

  useEffect(() => {
    const element = wordGapContainerRef.current;
    if (!element || typeof ResizeObserver === "undefined") return undefined;

    const updateWrappedState = () => {
      const children = [...element.children];
      const firstTop = children[0]?.offsetTop;
      setIsWrapped(children.some((child) => child.offsetTop > firstTop + 2));
    };

    const observer = new ResizeObserver(updateWrappedState);
    observer.observe(element);
    updateWrappedState();
    return () => observer.disconnect();
  }, [sentence.id, sentence.word]);
  const shakeTimerRef = useRef(null);

  useEffect(() => () => {
    if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
  }, []);

  // Открытые буквы показываются как подсказки,
  // но пользователь должен ввести каждую букву самостоятельно.
  function focusAt(index) {
    if (index >= 0 && index < letters.length) {
      inputRefs.current[index]?.focus();
      return true;
    }

    return false;
  }

  if (lastInputRef) {
    lastInputRef.focusAt = focusAt;
  }

  // При открытии карточки фокусируемся на первой пустой позиции.
  useEffect(() => {
    if (disabled || !autoFocus) return;

    const firstEmpty = value.findIndex(
      (letter) => !letter
    );

    if (firstEmpty >= 0) {
      focusAt(firstEmpty);
    }
  }, [sentence.id, sentence.word, disabled]);

  function handleChange(index, rawValue) {
    const character = [...rawValue].slice(-1)[0] || "";

    if (character && rejectCyrillic && /[\u0400-\u04FF]/u.test(character)) {
      onInvalidInput?.();
      return;
    }

    if (character && !/^\p{L}$/u.test(character)) {
      return;
    }

    // Нельзя перескочить через открытую букву: сначала пользователь
    // обязан ввести её, даже если нажал мышкой на следующую ячейку.
    const firstUnfilledOpened = letters.findIndex((_, position) =>
      opened.has(position) &&
      (!value[position] ||
        value[position].toLocaleLowerCase() !== letters[position].toLocaleLowerCase())
    );

    if (character && firstUnfilledOpened >= 0 && index > firstUnfilledOpened) {
      focusAt(firstUnfilledOpened);
      return;
    }

    // В открытой ячейке принимается только показанная буква.
    if (character && opened.has(index) &&
      character.toLocaleLowerCase() !== letters[index].toLocaleLowerCase()) {
      playLetterEffect(soundEnabled, true);
      setShakingIndex(-1);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      window.setTimeout(() => setShakingIndex(index), 0);
      shakeTimerRef.current = window.setTimeout(() => setShakingIndex(-1), 420);
      focusAt(index);
      return;
    }

    if (character) playLetterEffect(soundEnabled);

    const next = [...value];
    next[index] = character;

    onChange(next);

    // После ввода переходим на следующую пустую позицию.
    // Открытые буквы не пропускаются, пока не введены.
    if (character) {
      let nextIndex = index + 1;

      while (
        nextIndex < letters.length &&
        next[nextIndex]
      ) {
        nextIndex++;
      }

      if (nextIndex < letters.length) {
        focusAt(nextIndex);
      } else {
        nextInputRef?.current?.focus();
      }
    }
  }

  function handleKeyDown(index, event) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      focusAt(index - 1);
      return;
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      focusAt(index + 1);
      return;
    }

    if (event.key === "Backspace") {
      event.preventDefault();

      // Если в текущей клетке есть буква — удаляем её.
      // Если клетка пустая — удаляем ближайшую заполненную букву слева.
      // Разрешаем стирать и введённые буквы в открытых ячейках.
      // Если текущая ячейка пустая, удаляем ближайшую заполненную слева.
      let removeIndex = value[index] ? index : index - 1;
      while (removeIndex >= 0 && !value[removeIndex]) removeIndex--;

      // В начале слова тоже можно удалить букву: ищем первую заполненную
      // незакреплённую клетку справа, если слева от курсора букв нет.
      if (removeIndex < 0) {
        removeIndex = value.findIndex((letter, position) =>
          position > index && Boolean(letter) && !opened.has(position)
        );
      }

      if (removeIndex >= 0) {
        const next = [...value];
        next[removeIndex] = "";
        onChange(next);
        focusAt(removeIndex);
        return;
      }

      // Если в текущем слове букв нет, продолжаем удаление в предыдущем поле,
      // если компонент используется как часть составного ввода.
      if (previousWordValue && previousWordOnChange) {
        let previousWordIndex = previousWordValue.length - 1;
        while (previousWordIndex >= 0 && !previousWordValue[previousWordIndex]) {
          previousWordIndex--;
        }
        if (previousWordIndex >= 0) {
          const nextPreviousWord = [...previousWordValue];
          nextPreviousWord[previousWordIndex] = "";
          previousWordOnChange(nextPreviousWord);
          if (previousWordLastInputRef?.focusAt) {
            previousWordLastInputRef.focusAt(previousWordIndex);
          } else {
            previousWordLastInputRef?.current?.focus();
          }
        }
      }
    }
  }

  return (
    <span
      ref={(element) => {
        wordGapContainerRef.current = element;
        if (typeof containerRef === "function") containerRef(element);
        else if (containerRef) containerRef.current = element;
      }}
      className={`word-gap-container${isWrapped ? " is-wrapped" : ""}`}
      style={{
        display: "inline-flex",
        alignItems: "baseline",
        gap: "6px 8px",
        flexWrap: "wrap",
        minWidth: 0,
        maxWidth: "100%",
        whiteSpace: "normal",
        verticalAlign: "baseline",
      }}
    >
      {visualLetterGroups.map((group, groupIndex) => (
        <span
          key={`${sentence.id}-syllable-${groupIndex}`}
          className="word-gap-syllable"
          style={{ display: "inline-flex", alignItems: "baseline", gap: "8px", flex: "0 0 auto" }}
        >
          {group.map(({ letter, index }) => {
            const isOpened = revealAll || opened.has(index);
            const isMistake = showMistakes && Boolean(value[index]) &&
              value[index].toLowerCase() !== letter.toLowerCase();

            return (
              <input
                key={`${sentence.id}-${index}`}
                ref={(element) => {
                  inputRefs.current[index] = element;
                  if (index === 0 && firstInputRef) {
                    firstInputRef.current = element;
                  }
                  if (index === letters.length - 1 && lastInputRef) {
                    lastInputRef.current = element;
                  }
                }}
                className={`word-gap word-gap-letter${value[index] ? " is-typed" : ""}${isMistake ? " word-gap-mistake" : ""}${shakingIndex === index ? " is-shaking" : ""}`}
                type="text"
                inputMode="text"
                maxLength={1}
                value={revealAll ? "" : (value[index] || "")}
                placeholder={isOpened ? letter : "*"}
                onChange={(event) => handleChange(index, event.target.value)}
                onKeyDown={(event) => handleKeyDown(index, event)}
                disabled={disabled}
                autoFocus={autoFocus && index === 0}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-label={t("card.letter").replace("{number}", String(index + 1))}
                style={{
                  width: "calc(1.4em + 2px)",
                  minWidth: "calc(1.4em + 2px)",
                  maxWidth: "calc(1.4em + 2px)",
                  flex: "0 0 calc(1.4em + 2px)",
                  height: "calc(1.8em + 2px)",
                  margin: 0,
                  padding: "0 1px",
                  textAlign: "center",
                  font: "inherit",
                  fontSize: "calc(1.2em + 2px)",
                  lineHeight: 1.2,
                  border: "none",
                  borderBottom: `2px solid ${
                    isMistake ? "#dc2626" : isOpened ? "#15803d" : "#3157d5"
                  }`,
                  borderRadius: 0,
                  backgroundColor: isMistake
                    ? "#fee2e2"
                    : isOpened ? "#d9eddd" : value[index] ? "#f1f7ee" : "#f0f3ff",
                  color: isMistake ? "#dc2626" : isOpened ? "#15803d" : value[index] ? "#79ad45" : "#172033",
                  fontWeight: isMistake || isOpened || value[index] ? 800 : 500,
                  outlineOffset: "1px",
                  opacity: 1,
                }}
              />
            );
          })}
        </span>
      ))}
    </span>
  );
}

export default WordGap;
