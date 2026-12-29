export function getWordImageKey(sentence) {
  return String(
    sentence?.sourceId ||
    sentence?.id ||
    sentence?.imageWord ||
    sentence?.word ||
    ""
  ).trim();
}
