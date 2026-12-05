import { GoogleGenAI } from "@google/genai";

/** Create a Gemini client while treating an API version in AI_BASE_URL as the SDK's apiVersion. */
export function createGeminiClient() {
  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) throw new Error("AI_API_KEY is not configured.");

  const base = new URL(process.env.AI_BASE_URL || "https://generativelanguage.googleapis.com/v1beta");
  const versionMatch = base.pathname.match(/\/(v\d+(?:beta\d*)?)\/?$/i);
  const apiVersion = versionMatch?.[1] || "v1beta";
  if (versionMatch) base.pathname = base.pathname.slice(0, versionMatch.index) || "/";
  base.search = "";
  base.hash = "";

  return new GoogleGenAI({
    apiKey,
    httpOptions: { baseUrl: base.toString(), apiVersion },
  });
}
