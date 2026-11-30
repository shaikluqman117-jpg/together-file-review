export const VOICE_LANGUAGES = [
  { id: "en-IN", label: "English", recognition: "en-IN" },
  { id: "ta-IN", label: "தமிழ்", recognition: "ta-IN" },
  { id: "hi-IN", label: "हिन्दी", recognition: "hi-IN" },
  { id: "hinglish", label: "Hinglish", recognition: "hi-IN" },
] as const;

export type VoiceLanguage = (typeof VOICE_LANGUAGES)[number]["id"];

// Browsers have no separate Hinglish locale; Hindi recognition accepts mixed speech.
export function recognitionLocale(language: VoiceLanguage) {
  return language === "hinglish" ? "hi-IN" : language;
}