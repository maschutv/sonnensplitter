// Text aus fremder Hand, z. B. Namen von Mitspielern.

export const NAME_MAX = 14;

/** Entschärft Text: keine Steuer- oder Richtungszeichen, keine Überlänge. */
export const saubererText = (t, max) => [...String(t).normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '')].slice(0, max).join('').trim();
