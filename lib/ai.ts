// Any OpenAI-compatible chat endpoint works (Groq, OpenAI, OpenRouter, local Ollama at http://localhost:11434/v1).
const BASE_URL = process.env.AI_BASE_URL || "https://api.groq.com/openai/v1";
const MODEL = process.env.AI_MODEL || "openai/gpt-oss-120b";

export type AIMessage = { role: "system" | "user" | "assistant"; content: string };

export async function chatCompletion(messages: AIMessage[], maxTokens: number): Promise<string> {
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.AI_API_KEY ?? ""}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      max_tokens: maxTokens,
      temperature: 0.7,
      // gpt-oss reasoning tokens count toward max_tokens; keep them small so the answer isn't cut off
      ...(MODEL.startsWith("openai/gpt-oss") && { reasoning_effort: "low" }),
    }),
  });
  if (!res.ok) throw new Error(`AI service error: ${res.status} ${await res.text()}`);

  const data = await res.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error("No response from AI model");
  return text.trim();
}
