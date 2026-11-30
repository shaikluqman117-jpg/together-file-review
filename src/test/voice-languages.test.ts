import { recognitionLocale } from "@/lib/voice-languages";

test("Hindi microphone uses the Indian Hindi locale", () => {
  expect(recognitionLocale("hi-IN")).toBe("hi-IN");
});

test("Hinglish microphone uses Hindi recognition for mixed speech", () => {
  expect(recognitionLocale("hinglish")).toBe("hi-IN");
});