// LABEL IQ — Cloudflare Worker API Proxy
// Keeps GEMINI_API_KEY and ELEVENLABS_API_KEY strictly on the server
// so any phone opening the QR code works immediately with zero setup.

const ALLOWED_ORIGINS = new Set([
  "https://titoliviomilazzo.github.io",
  "http://localhost:8080",
  "http://127.0.0.1:8080",
  "http://localhost:5500",
  "http://127.0.0.1:5500",
  "http://localhost:3000"
]);

const VOICES = {
  child: "pFZP5JQG7iQjIQuC4Bku",
  adult: "EXAVITQu4vr4xnSDxMaL",
  senior: "JBFqnCBsd6RMkjVDRZzb"
};

function corsHeaders(request) {
  const origin = request.headers.get("Origin") || "";
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : "https://titoliviomilazzo.github.io";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

function json(data, status, request) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders(request) }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    if (url.pathname === "/health" && request.method === "GET") {
      return json({
        ok: true,
        gemini: Boolean(env.GEMINI_API_KEY),
        elevenlabs: Boolean(env.ELEVENLABS_API_KEY)
      }, 200, request);
    }

    if (url.pathname === "/analyze" && request.method === "POST") {
      if (!env.GEMINI_API_KEY) {
        return json({ error: "GEMINI_API_KEY is not configured on Worker." }, 500, request);
      }
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: "Invalid JSON body." }, 400, request);
      }

      const imageBase64 = String(body.imageBase64 || "");
      const mimeType = String(body.mimeType || "image/jpeg");
      const outLang = String(body.lang || "English").slice(0, 24);

      if (!imageBase64 || imageBase64.length > 10_000_000) {
        return json({ error: "Missing or oversized image payload." }, 400, request);
      }

      const prompt = `Read this product label in ANY language strictly from visible text. Never guess; if blurry or unreadable set unclear=true.
Translate allergens into standard English Title Case (Peanuts, Milk, Soy, Wheat, Eggs, Tree Nuts, Shellfish).
Write name and raw in ${outLang}.
Return ONLY JSON:
{"name":"Product name","category":"food|chemical|cosmetic","allergens":[],"cross":[],"sugarG":0,"hazard":false,"unclear":false,"raw":"Short summary of visible ingredients and warnings"}`;

      const geminiResp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }, { inlineData: { mimeType, data: imageBase64 } }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.1 }
          })
        }
      );

      if (!geminiResp.ok) {
        const errText = await geminiResp.text().catch(() => "");
        return json({ error: `Gemini HTTP ${geminiResp.status}`, detail: errText.slice(0, 200) }, geminiResp.status, request);
      }

      const data = await geminiResp.json();
      const rawJsonText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
      try {
        const parsed = JSON.parse(rawJsonText);
        return json(parsed, 200, request);
      } catch {
        return json({ error: "Model returned non-JSON output.", raw: rawJsonText.slice(0, 200) }, 502, request);
      }
    }

    if (url.pathname === "/tts" && request.method === "POST") {
      if (!env.ELEVENLABS_API_KEY) {
        return json({ error: "ELEVENLABS_API_KEY is not configured on Worker." }, 500, request);
      }
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: "Invalid JSON body." }, 400, request);
      }

      const text = String(body.text || "").trim().slice(0, 400);
      const tone = String(body.tone || "adult");
      const lang = String(body.lang || "en");
      if (!text) return json({ error: "Missing text." }, 400, request);

      const voiceId = VOICES[tone] || VOICES.adult;
      const modelId = lang === "en" ? "eleven_flash_v2_5" : "eleven_multilingual_v2";
      const speed = tone === "senior" ? 0.85 : 0.98;

      const elResp = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`,
        {
          method: "POST",
          headers: {
            "xi-api-key": env.ELEVENLABS_API_KEY,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg"
          },
          body: JSON.stringify({
            text,
            model_id: modelId,
            voice_settings: {
              stability: tone === "senior" ? 0.72 : 0.45,
              similarity_boost: 0.75,
              speed
            }
          })
        }
      );

      if (!elResp.ok) {
        return json({ error: `ElevenLabs HTTP ${elResp.status}` }, elResp.status, request);
      }

      return new Response(elResp.body, {
        status: 200,
        headers: {
          "Content-Type": "audio/mpeg",
          "Cache-Control": "public, max-age=3600",
          ...corsHeaders(request)
        }
      });
    }

    return json({ error: "Not found" }, 404, request);
  }
};
