const ALLOWED = ["http://localhost:8000", "https://minoxidil-20a58.web.app"];
const MODEL = "gemini-3.5-flash-lite";

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = {
      "Access-Control-Allow-Origin": ALLOWED.includes(origin) ? origin : ALLOWED[1],
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };
    const reply = (body, status = 200) => Response.json(body, { status, headers });

    if (request.method === "OPTIONS") return new Response(null, { headers });
    if (request.method !== "POST" || !ALLOWED.includes(origin))
      return reply({ error: "Not allowed" }, 403);

    const data = await request.json().catch(() => null);
    const question = String(data?.question || "").trim();
    if (!question || question.length > 1000)
      return reply({ error: "প্রশ্ন ১–১০০০ অক্ষরের হতে হবে" }, 400);

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
        body: JSON.stringify({
          system_instruction: { parts: [{ text:
            "You answer general questions about minoxidil in the user's language. " +
            "Do not diagnose or prescribe; suggest a doctor for personal issues. " +
            "Never invent reviews, studies or links." }] },
          contents: [{ role: "user", parts: [{ text: question }] }],
        }),
      }
    );
    if (!res.ok) return reply({ error: "AI error " + res.status }, 502);

    const out = await res.json();
    const answer = (out.candidates?.[0]?.content?.parts || [])
      .filter(p => !p.thought).map(p => p.text || "").join("");
    return reply({ answer: answer || "উত্তর পাওয়া যায়নি" });
  },
};
