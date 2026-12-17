// Gemini request and response handling for the `ask` function. No Firebase imports, so it is unit-tested directly.

/** Check https://ai.google.dev/gemini-api/docs/models before deploying; names change often. */
export const MODEL = "gemini-3.5-flash";
export const MAX_QUESTION = 500;
export const MAX_TURNS = 6;

export type Turn = { role: "user" | "assistant"; text: string };
export type Source = { title: string; uri: string };
export type Answer = { text: string; sources: Source[] };

const SYSTEM = `You are Qaalib's guide to Islamic knowledge for ordinary Muslims.
Answer in the language code given, plainly and briefly, with numbered steps when the answer is a practice.
Ground every ruling in the Quran, authentic hadith (prefer sunnah.com) or recognised scholars (such as islamqa.info).
Where the madhabs differ, say so briefly rather than picking one.
Never issue a personal fatwa (divorce, inheritance shares, medical or legal cases): explain the general principle and advise asking a qualified scholar.
If you are not sure, say so. Do not invent hadith, references or numbers.`;

/** The REST body for generateContent, with Google Search grounding for the sources. */
export function buildRequest(question: string, history: Turn[], language: string) {
  return {
    systemInstruction: { parts: [{ text: `${SYSTEM}\nLanguage: ${language}` }] },
    contents: [...history.slice(-MAX_TURNS), { role: "user", text: question }].map((t) => ({
      role: t.role === "assistant" ? "model" : "user",
      parts: [{ text: t.text }],
    })),
    tools: [{ google_search: {} }],
  };
}

type GeminiResponse = {
  candidates?: {
    content?: { parts?: { text?: string }[] };
    groundingMetadata?: { groundingChunks?: { web?: { uri?: string; title?: string } }[] };
  }[];
};

/** Joins the answer text and keeps only the web pages the model actually grounded on, once each. */
export function parseResponse(body: GeminiResponse): Answer {
  const candidate = body.candidates?.[0];
  const text = (candidate?.content?.parts ?? [])
    .map((p) => p.text ?? "")
    .join("")
    .trim();
  const sources: Source[] = [];
  for (const chunk of candidate?.groundingMetadata?.groundingChunks ?? []) {
    const { uri, title } = chunk.web ?? {};
    if (uri && !sources.some((s) => s.uri === uri)) sources.push({ uri, title: title || uri });
  }
  return { text, sources };
}

/** Throws a message safe to show when the input is not a usable question. */
export function validate(data: unknown): { question: string; history: Turn[]; language: string } {
  const d = (data ?? {}) as Record<string, unknown>;
  const question = typeof d.question === "string" ? d.question.trim() : "";
  if (!question || question.length > MAX_QUESTION) throw new Error("question");
  const history = Array.isArray(d.history)
    ? d.history
        .filter(
          (t): t is Turn =>
            (t?.role === "user" || t?.role === "assistant") && typeof t?.text === "string",
        )
        .map((t) => ({ role: t.role, text: t.text.slice(0, 4000) }))
    : [];
  const language =
    typeof d.language === "string" && /^[a-z]{2}$/.test(d.language) ? d.language : "en";
  return { question, history, language };
}

/** Stand-in answer for the emulator, so the app can be tried without a Gemini key. */
export const MOCK: Answer = {
  text: "This is a test answer from the local emulator. Set the GEMINI_API_KEY secret to get real answers.",
  sources: [{ title: "Sunnah.com", uri: "https://sunnah.com" }],
};
