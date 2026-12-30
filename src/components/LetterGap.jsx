import { useEffect, useRef, useState } from "react";
import { playLetterEffect } from "../utils/letterEffects.js";
import { useLanguage } from "../i18n/LanguageContext.jsx";

// Explicit pronunciations override the lightweight English syllable heuristic.
const WORD_SYLLABLES = {
  consequences: ["con", "se", "quen", "ces"],
};

const VOWELS = new Set(["a", "e", "i", "o", "u", "y"]);
const CONSONANT_DIGRAPHS = ["ch", "sh", "th", "ph", "wh", "ck", "ng"];

function splitIntoSyllables(word) {
  const normalized = String(word || "").toLocaleLowerCase();
  const letters = [...normalized];
  if (letters.length < 4 || !letters.every((letter) => /\p{L}/u.test(letter))) return null;

  const nuclei = [];
  for (let index = 0; index < letters.length; index++) {
    const letter = letters[index];
    const previous = letters[index - 1];
    // In qu-, u normally belongs to the consonant onset rather than a vowel nucleus.
    const isVowel = VOWELS.has(letter) && !(letter === "u" && previous === "q");
    if (isVowel && !(index > 0 && VOWELS.has(previous) && !(letter === "u" && previous === "q"))) {
      nuclei.push(index);
    }
  }

  if (nuclei.length < 2) return null;

  const boundaries = [0];
  for (let index = 0; index < nuclei.length - 1; index++) {
    const leftNucleusEnd = nuclei[index];
    const rightNucleusStart = nuclei[index + 1];
    const cluster = letters.slice(leftNucleusEnd + 1, rightNucleusStart);
    if (cluster.length === 0) continue;

    // Keep common two-letter consonant sounds together. Otherwise use a
    // maximum-onset heuristic, leaving up to two consonants with the next vowel.
    const clusterText = cluster.join("");
    let onsetLength = cluster.length >= 2 ? 2 : 1;
    if (CONSONANT_DIGRAPHS.some((digraph) => clusterText.endsWith(digraph))) {
      onsetLength = Math.min(cluster.length, 2);
    }
    const boundary = rightNucleusStart - onsetLength;
    if (boundary > boundaries[boundaries.length - 1]) boundaries.push(boundary);
  }
  boundaries.push(letters.length);

  const syllables = boundaries.slice(0, -1).map((start, index) =>
    letters.slice(start, boundaries[index + 1]).join("")
  ).filter(Boolean);

  return syllables.length > 1 && syllables.join("") === normalized ? syllables : null;
}

function getVisualLetterGroups(word) {
  const letters = [...word];
  const normalized = String(word || "").toLocaleLowerCase();
  const syllables = WORD_SYLLABLES[normalized] || splitIntoSyllables(normalized);
  if (!syllables || syllables.join("") !== normalized) {
    return letters.map((letter, index) => ({ letters: [{ letter, index }], breakBefore: false }));
  }

  let position = 0;
  let lettersBefore = 0;
  let hasSplitAfterNine = false;
  return syllables.map((syllable) => {
    const group = [...syllable].map((letter) => ({
      letter: letters[position],
      index: position++,
    }));
    const breakBefore = letters.length > 9 && lettersBefore >= 9 && !hasSplitAfterNine;
    if (breakBefore) hasSplitAfterNine = true;
    lettersBefore += group.length;
    return { letters: group, breakBefore };
  });
}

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
      const children = [...element.children].filter((child) => child.dataset.letterGroup === "true");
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

  function focusAt(index) {
    if (index >= 0 && index < letters.length) {
      inputRefs.current[index]?.focus();
      return true;
    }
    return false;
  }

  if (lastInputRef) lastInputRef.focusAt = focusAt;

  useEffect(() => {
    if (disabled || !autoFocus) return;
    const firstEmpty = value.findIndex((letter) => !letter);
    if (firstEmpty >= 0) focusAt(firstEmpty);
  }, [sentence.id, sentence.word, disabled]);

  function handleChange(index, rawValue) {
    const character = [...rawValue].slice(-1)[0] || "";
    if (character && rejectCyrillic && /[\u0400-\u04FF]/u.test(character)) {
      onInvalidInput?.();
      return;
    }
    if (character && !/^\p{L}$/u.test(character)) return;

    const firstUnfilledOpened = letters.findIndex((_, position) =>
      opened.has(position) &&
      (!value[position] || value[position].toLocaleLowerCase() !== letters[position].toLocaleLowerCase())
    );
    if (character && firstUnfilledOpened >= 0 && index > firstUnfilledOpened) {
      focusAt(firstUnfilledOpened);
      return;
    }
    if (character && opened.has(index) && character.toLocaleLowerCase() !== letters[index].toLocaleLowerCase()) {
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

    if (character) {
      let nextIndex = index + 1;
      while (nextIndex < letters.length && next[nextIndex]) nextIndex++;
      if (nextIndex < letters.length) focusAt(nextIndex);
      else nextInputRef?.current?.focus();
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
      let removeIndex = value[index] ? index : index - 1;
      while (removeIndex >= 0 && !value[removeIndex]) removeIndex--;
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
      if (previousWordValue && previousWordOnChange) {
        let previousWordIndex = previousWordValue.length - 1;
        while (previousWordIndex >= 0 && !previousWordValue[previousWordIndex]) previousWordIndex--;
        if (previousWordIndex >= 0) {
          const nextPreviousWord = [...previousWordValue];
          nextPreviousWord[previousWordIndex] = "";
          previousWordOnChange(nextPreviousWord);
          if (previousWordLastInputRef?.focusAt) previousWordLastInputRef.focusAt(previousWordIndex);
          else previousWordLastInputRef?.current?.focus();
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
      {visualLetterGroups.map(({ letters: group, breakBefore }, groupIndex) => (
        <React.Fragment key={`${sentence.id}-syllable-${groupIndex}`}>
          {breakBefore && <span aria-hidden="true" style={{ flexBasis: "100%", height: 0, padding: 0, margin: 0 }} />}
          <span
            data-letter-group="true"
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
                    if (index === 0 && firstInputRef) firstInputRef.current = element;
                    if (index === letters.length - 1 && lastInputRef) lastInputRef.current = element;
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
                    borderBottom: `2px solid ${isMistake ? "#dc2626" : isOpened ? "#15803d" : "#3157d5"}`,
                    borderRadius: 0,
                    backgroundColor: isMistake ? "#fee2e2" : isOpened ? "#d9eddd" : value[index] ? "#f1f7ee" : "#f0f3ff",
                    color: isMistake ? "#dc2626" : isOpened ? "#15803d" : value[index] ? "#79ad45" : "#172033",
                    fontWeight: isMistake || isOpened || value[index] ? 800 : 500,
                    outlineOffset: "1px",
                    opacity: 1,
                  }}
                />
              );
            })}
          </span>
        </React.Fragment>
      ))}
    </span>
  );
}

export default WordGap;
