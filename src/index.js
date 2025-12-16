export default {
  async fetch(request, env, ctx) {
    if (request.method === "GET") {
      return new Response("DadJokes worker is up", { status: 200 });
    }

    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    const contentType = request.headers.get("content-type") || "";
    if (!contentType.includes("application/x-www-form-urlencoded")) {
      return new Response("Unsupported Media Type", { status: 415 });
    }

    const form = await request.formData();
    const bodyRaw = (form.get("Body") || "").toString();
    const body = bodyRaw.trim().toLowerCase();

    const hasDad = body.includes("dad");
    const hasDirty = body.includes("dirty");
    const hasNerdy = body.includes("nerdy");

    let text = null;
    try {
      if (hasDad) {
        text = await fetchDadJoke();
      } else if (hasNerdy) {
        text = await fetchChuckNorrisJoke({ category: "dev" });
      } else if (hasDirty) {
        text = await fetchChuckNorrisJoke({ category: "explicit" });
      } else {
        text = await fetchChuckNorrisJoke();
      }
    } catch (e) {
      text = null;
    }

    const message = text || "Sorry, I couldn't fetch a joke right now.";

    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Message>${escapeXml(message)}</Message>
</Response>`;

    return new Response(twiml, {
      status: 200,
      headers: {
        "content-type": "text/xml; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  },
};

async function fetchDadJoke() {
  const resp = await fetch("https://icanhazdadjoke.com/", {
    method: "GET",
    headers: {
      accept: "application/json",
      "user-agent": "DadJokes Cloudflare Worker (Twilio webhook)",
    },
  });

  if (!resp.ok) return null;

  const data = await resp.json();
  return typeof data?.joke === "string" ? data.joke : null;
}

async function fetchChuckNorrisJoke({ category } = {}) {
  const url = new URL("https://api.chucknorris.io/jokes/random");
  if (category) url.searchParams.set("category", category);

  const resp = await fetch(url.toString(), {
    method: "GET",
    headers: {
      accept: "application/json",
      "user-agent": "DadJokes Cloudflare Worker (Twilio webhook)",
    },
  });

  if (!resp.ok) return null;

  const data = await resp.json();
  return typeof data?.value === "string" ? data.value : null;
}

function escapeXml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}