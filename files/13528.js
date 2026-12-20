// code from goatstore
// api: https://store.cloudrx.cyou
const axios = require("axios");

const fs = require("fs-extra");

const path = require("path");


const VERSION = "2.2";


// ====== KEYS: যেগুলো আছে বসাও, বাকিগুলো ফাঁকা রাখো ======

// caption.js থেকে groq আর openrouter key কপি করে বসাও

const KEYS = {

  gemini: "AQ.Ab8RN6I7H4XmBjcLlqkJwRgroGUOTt8ONs49cgN1rs-3PPHSLA",          // aistudio.google.com (valid key হলে সেরা কোয়ালিটি + ছবি এডিট)

  openai: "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",          // platform.openai.com (gpt-image-1)

  cloudflare_id: "ece63855d255eb8eef2142c64da0fbd9",   // Cloudflare Account ID  (ফ্রি, FLUX)

  cloudflare_token: "cfat_gi47jK1ad5xvL2sAaVjTwNVwFR05PkOyg2Z2YHmxaf3215f0",// Cloudflare Workers AI API token

  huggingface: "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",     // huggingface.co/settings/tokens (ফ্রি, FLUX)

  openrouter: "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",      // ছবি বোঝা + প্রম্পট উন্নত করা + ছবি বানানো

  groq: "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"             // ছবি বোঝা + প্রম্পট উন্নত করা (ফ্রি)

};

// ======================================================


const STYLES = {

  anime: "anime style, vibrant colors, highly detailed",

  real: "photorealistic, ultra detailed, 8k, cinematic lighting",

  "3d": "3D render, soft lighting, highly detailed",

  art: "digital painting, detailed, artstation",

  cartoon: "cartoon style, bold colors, clean lines",

  logo: "minimal vector logo, clean flat design, white background",

  dark: "dark moody cinematic atmosphere, dramatic lighting",

  crayon: "children's crayon drawing on white paper, simple shapes, bright colors, cute and playful"

};

const SIZES = { square: [1024, 1024], wide: [1344, 768], tall: [768, 1344] };


const sleep = ms => new Promise(r => setTimeout(r, ms));

const short = e => String((e && e.response && e.response.data && (e.response.data.error?.message || e.response.data.error || e.response.data.message)) || (e && e.message) || e).slice(0, 90);


// Pollinations ওয়াটারমার্ক: ছবির নিচের ৭% কেটে ফেলে (canvas না থাকলে ছবি যেমন তেমনই থাকে)

async function cropMark(buf) {

  try {

    let C;

    try { C = require("@napi-rs/canvas"); } catch (e) { C = require("canvas"); }

    const img = await C.loadImage(buf);

    const keep = img.height - Math.round(img.height * 0.07);

    const cv = C.createCanvas(img.width, keep);

    cv.getContext("2d").drawImage(img, 0, 0, img.width, keep, 0, 0, img.width, keep);

    return cv.toBuffer("image/png");

  } catch (e) {

    return buf;

  }

}


// ---------- ছোট helper ----------

async function toEnglish(text) {

  if (!/[^\x00-\x7F]/.test(text)) return text;

  try {

    const r = await axios.get("https://translate.googleapis.com/translate_a/single", {

      params: { client: "gtx", sl: "auto", tl: "en", dt: "t", q: text }, timeout: 15000

    });

    return (r.data[0] || []).map(x => x[0]).join("") || text;

  } catch (e) { return text; }

}


async function chatCall(base, key, model, system, userText, imgB64) {

  const content = imgB64

    ? [{ type: "text", text: userText }, { type: "image_url", image_url: { url: "data:image/jpeg;base64," + imgB64 } }]

    : userText;

  const r = await axios.post(base + "/chat/completions", {

    model, temperature: 0.7, max_tokens: 400,

    messages: [{ role: "system", content: system }, { role: "user", content }]

  }, { headers: { Authorization: "Bearer " + key }, timeout: 40000 });

  const out = r.data.choices?.[0]?.message?.content;

  if (!out) throw new Error("empty");

  return out.trim();

}


async function groqModels(vision) {

  const r = await axios.get("https://api.groq.com/openai/v1/models", { headers: { Authorization: "Bearer " + KEYS.groq }, timeout: 15000 });

  const ids = (r.data.data || []).map(m => m.id);

  const v = ids.filter(i => /vision|scout|maverick|qwen|vl/i.test(i) && !/whisper|guard|tts/i.test(i));

  const t = ids.filter(i => /llama-3\.3|llama-3\.1|llama|gpt-oss|qwen/i.test(i) && !/whisper|guard|tts|vision/i.test(i));

  return (vision ? v : t).slice(0, 3);

}


async function orModels(vision) {

  const r = await axios.get("https://openrouter.ai/api/v1/models", { timeout: 15000 });

  return (r.data.data || []).filter(m => {

    const free = m.pricing && Number(m.pricing.prompt) === 0 && Number(m.pricing.completion) === 0;

    const img = (m.architecture?.input_modalities || []).includes("image");

    const outText = (m.architecture?.output_modalities || ["text"]).join() === "text";

    return free && outText && (vision ? img : true);

  }).map(m => m.id).slice(0, 3);

}


// সব LLM এ একে একে চেষ্টা (Groq -> OpenRouter)

async function llm(system, userText, imgB64) {

  const vision = !!imgB64;

  if (KEYS.groq) {

    try {

      for (const m of await groqModels(vision)) {

        try { return await chatCall("https://api.groq.com/openai/v1", KEYS.groq, m, system, userText, imgB64); } catch (e) {}

      }

    } catch (e) {}

  }

  if (KEYS.openrouter) {

    try {

      for (const m of await orModels(vision)) {

        try { return await chatCall("https://openrouter.ai/api/v1", KEYS.openrouter, m, system, userText, imgB64); } catch (e) {}

      }

    } catch (e) {}

  }

  return null;

}


async function enhance(userText, style, imgB64) {

  const system =

    "You write prompts for an AI image generator. Reply with ONE English image prompt only, max 70 words, no quotes, no explanation. " +

    "Be concrete: subject, composition, colors, lighting, art style. If a reference picture is given, describe what is in it (subjects, layout, colors) and apply the requested style/changes.";

  const ask = `Request: ${userText || "recreate this picture"}\n${style ? "Style: " + style : ""}`;

  const out = await llm(system, ask, imgB64);

  return out ? out.replace(/^["'`]+|["'`]+$/g, "").slice(0, 700) : null;

}


// ---------- ছবি বানানোর provider ----------

const PROVIDERS = [

  {

    name: "Gemini", ok: () => KEYS.gemini,

    run: async (p, w, h, src) => {

      const parts = [{ text: p }];

      if (src) parts.push({ inline_data: { mime_type: "image/jpeg", data: src } });

      const r = await axios.post("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent",

        { contents: [{ parts }] }, { headers: { "x-goog-api-key": KEYS.gemini }, timeout: 90000 });

      const ps = r.data.candidates?.[0]?.content?.parts || [];

      const d = ps.find(x => (x.inlineData || x.inline_data));

      if (!d) throw new Error("no image");

      return Buffer.from((d.inlineData || d.inline_data).data, "base64");

    }

  },

  {

    name: "OpenAI", ok: () => KEYS.openai,

    run: async (p, w, h) => {

      const r = await axios.post("https://api.openai.com/v1/images/generations",

        { model: "gpt-image-1", prompt: p, size: "1024x1024" },

        { headers: { Authorization: "Bearer " + KEYS.openai }, timeout: 120000 });

      return Buffer.from(r.data.data[0].b64_json, "base64");

    }

  },

  {

    name: "Cloudflare FLUX", ok: () => KEYS.cloudflare_id && KEYS.cloudflare_token,

    run: async (p) => {

      const r = await axios.post(`https://api.cloudflare.com/client/v4/accounts/${KEYS.cloudflare_id}/ai/run/@cf/black-forest-labs/flux-1-schnell`,

        { prompt: p, steps: 8 }, { headers: { Authorization: "Bearer " + KEYS.cloudflare_token }, timeout: 90000 });

      const b = r.data.result?.image;

      if (!b) throw new Error("no image");

      return Buffer.from(b, "base64");

    }

  },

  {

    name: "HuggingFace FLUX", ok: () => KEYS.huggingface,

    run: async (p) => {

      const r = await axios.post("https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell",

        { inputs: p }, { headers: { Authorization: "Bearer " + KEYS.huggingface }, responseType: "arraybuffer", timeout: 120000 });

      return Buffer.from(r.data);

    }

  },

  {

    name: "OpenRouter", ok: () => KEYS.openrouter,

    run: async (p) => {

      const r = await axios.post("https://openrouter.ai/api/v1/chat/completions",

        { model: "google/gemini-2.5-flash-image", modalities: ["image", "text"], messages: [{ role: "user", content: p }] },

        { headers: { Authorization: "Bearer " + KEYS.openrouter }, timeout: 120000 });

      const u = r.data.choices?.[0]?.message?.images?.[0]?.image_url?.url;

      if (!u) throw new Error("no image");

      return Buffer.from(u.split(",")[1], "base64");

    }

  },

  {

    name: "Pollinations", ok: () => true,

    run: async (p, w, h) => {

      const errs = [];

      for (const model of ["flux", "turbo", ""]) {

        for (let i = 0; i < 2; i++) {

          const url = "https://image.pollinations.ai/prompt/" + encodeURIComponent(p.slice(0, 900)) +

            `?width=${w}&height=${h}&seed=${Math.floor(Math.random() * 1e6)}&nologo=true&safe=true` + (model ? "&model=" + model : "");

          const res = await axios.get(url, { responseType: "arraybuffer", timeout: 90000, validateStatus: () => true });

          const type = String(res.headers["content-type"] || "");

          if (res.status === 200 && type.startsWith("image") && res.data.length > 2000) return await cropMark(Buffer.from(res.data));

          if (res.status === 429) { await sleep(Math.min(parseInt(res.headers["retry-after"] || "20", 10) || 20, 45) * 1000); continue; }

          errs.push(`${model || "default"}:${res.status}`);

          break;

        }

      }

      throw new Error(errs.join(" "));

    }

  }

];


async function getSourceImage(event) {

  const pool = [];

  if (event.messageReply && event.messageReply.attachments) pool.push(...event.messageReply.attachments);

  if (event.attachments) pool.push(...event.attachments);

  const a = pool.find(x => x.type === "photo" || x.type === "animated_image" || x.url);

  if (!a || !a.url) return null;

  try {

    const r = await axios.get(a.url, { responseType: "arraybuffer", timeout: 30000 });

    return Buffer.from(r.data).toString("base64");

  } catch (e) { return null; }

}


module.exports = {

  config: {

    name: "imagine",

    aliases: ["aiimg", "aipic", "draw"],

    version: VERSION,

    author: "Zihad",

    countDown: 8,

    role: 0,

    shortDescription: { en: "AI দিয়ে ছবি বানায়/বদলায়" },

    longDescription: { en: "যা লিখবে সেই ছবি বানাবে; ছবিতে রিপ্লাই দিয়ে লিখলে সেই ছবি নতুন স্টাইলে বানাবে" },

    category: "ai",

    guide: {

      en: "{pn} <যা চাও>\nছবিতে রিপ্লাই দিয়ে: {pn} -crayon\nস্টাইল: -anime -real -3d -art -cartoon -logo -dark -crayon\nসাইজ: -wide -tall\n-raw = প্রম্পট উন্নত না করে সরাসরি\n{pn} status = কোন AI চালু আছে"

    }

  },


  onStart: async function ({ args, event, message }) {

    if ((args[0] || "").toLowerCase() === "test") {

      const w = await message.reply("🔎 প্রতিটা AI টেস্ট হচ্ছে...");

      const lines = [];

      for (const p of PROVIDERS) {

        if (!p.ok()) continue;

        try { await p.run("a red apple on a table", 512, 512); lines.push(`✅ ${p.name}`); }

        catch (e) { lines.push(`❌ ${p.name}: ${short(e)}`); }

      }

      message.unsend(w.messageID).catch(() => {});

      return message.reply(lines.join("\n") || "কোনো AI চালু নেই");

    }


    if ((args[0] || "").toLowerCase() === "status") {

      const on = PROVIDERS.filter(p => p.ok()).map(p => p.name).join(", ");

      return message.reply(`ছবি AI: ${on}\nপ্রম্পট/ছবি বোঝা: ${KEYS.groq ? "Groq " : ""}${KEYS.openrouter ? "OpenRouter" : ""}${!KEYS.groq && !KEYS.openrouter ? "কিছু নেই" : ""}\nv${VERSION}`);

    }


    let style = "", size = SIZES.square, raw = false;

    const words = [];

    for (const a of args) {

      const k = a.toLowerCase().replace(/^-+/, "");

      if (a.startsWith("-") && k === "raw") raw = true;

      else if (a.startsWith("-") && STYLES[k]) style = STYLES[k];

      else if (a.startsWith("-") && SIZES[k]) size = SIZES[k];

      else words.push(a);

    }


    let prompt = words.join(" ").trim();

    if (!prompt && event.messageReply && event.messageReply.body) prompt = event.messageReply.body.trim();


    const src = await getSourceImage(event);

    if (!prompt && !src) {

      return message.reply("🎨 কী ছবি চাও লিখো।\nযেমন: imagine একটা সাদা বাঘ বরফের উপর\nকোনো ছবিতে রিপ্লাই দিয়ে: imagine -crayon\nস্টাইল: -anime -real -3d -art -cartoon -logo -dark -crayon");

    }


    const wait = await message.reply("⏳ ছবি বানানো হচ্ছে...");

    const done = () => message.unsend(wait.messageID).catch(() => {});


    try {

      const english = await toEnglish(prompt);

      let finalPrompt = null;

      if (!raw) finalPrompt = await enhance(english, style, src);

      if (!finalPrompt) finalPrompt = [english || "recreate this picture", style].filter(Boolean).join(", ");


      const errors = [];

      for (const p of PROVIDERS) {

        if (!p.ok()) continue;

        try {

          const buf = await p.run(finalPrompt, size[0], size[1], src);

          if (!buf || buf.length < 2000) throw new Error("bad image");

          const dir = path.join(__dirname, "cache");

          fs.ensureDirSync(dir);

          const file = path.join(dir, `imagine_${Date.now()}.png`);

          fs.writeFileSync(file, buf);

          await message.reply({ body: `🎨 ${p.name}`, attachment: fs.createReadStream(file) });

          done();

          fs.remove(file).catch(() => {});

          return;

        } catch (e) {

          errors.push(`${p.name}: ${short(e)}`);

        }

      }

      done();

      message.reply(`❌ ছবি বানানো যায়নি (v${VERSION})\n${errors.slice(-4).join("\n")}`);

    } catch (e) {

      done();

      message.reply(`❌ ত্রুটি (v${VERSION}): ${short(e)}`);

    }

  }

};