// code from goatstore
// api: https://store.cloudrx.cyou
const axios = require("axios");

const fs = require("fs-extra");

const path = require("path");

const { createCanvas, loadImage } = require("canvas");


const sleep = (ms) => new Promise((r) => setTimeout(r, ms));


const FILTERS = {

  bw: "সাদা-কালো", sepia: "সেপিয়া", invert: "উল্টা রঙ", bright: "উজ্জ্বল", dark: "অন্ধকার",

  contrast: "কনট্রাস্ট", warm: "গরম রঙ", cool: "ঠান্ডা রঙ", blur: "ঝাপসা", pixel: "পিক্সেল",

  flip: "উল্টো (উপর-নিচ)", mirror: "আয়না (ডান-বাম)", rotate: "ঘোরানো ৯০°"

};


async function toEnglish(t) {

  if (!/[^\x00-\x7F]/.test(t)) return t;

  try {

    const r = await axios.get("https://translate.googleapis.com/translate_a/single", {

      params: { client: "gtx", sl: "auto", tl: "en", dt: "t", q: t }, timeout: 10000

    });

    return r.data[0].map((x) => x[0]).join("");

  } catch (e) { return t; }

}


async function applyFilter(buf, name) {

  const img = await loadImage(buf);

  let w = img.width, h = img.height;

  if (name === "rotate") [w, h] = [h, w];

  const c = createCanvas(w, h);

  const ctx = c.getContext("2d");


  if (name === "flip") { ctx.translate(0, h); ctx.scale(1, -1); ctx.drawImage(img, 0, 0); }

  else if (name === "mirror") { ctx.translate(w, 0); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0); }

  else if (name === "rotate") { ctx.translate(w, 0); ctx.rotate(Math.PI / 2); ctx.drawImage(img, 0, 0); }

  else if (name === "pixel" || name === "blur") {

    const k = name === "pixel" ? 0.04 : 0.12;

    const s = createCanvas(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));

    s.getContext("2d").drawImage(img, 0, 0, s.width, s.height);

    ctx.imageSmoothingEnabled = name === "blur";

    ctx.drawImage(s, 0, 0, w, h);

  } else {

    ctx.drawImage(img, 0, 0);

    const d = ctx.getImageData(0, 0, w, h), p = d.data;

    const cl = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

    for (let i = 0; i < p.length; i += 4) {

      let r = p[i], g = p[i + 1], b = p[i + 2];

      if (name === "bw") { r = g = b = 0.299 * r + 0.587 * g + 0.114 * b; }

      else if (name === "sepia") {

        const R = 0.393 * r + 0.769 * g + 0.189 * b, G = 0.349 * r + 0.686 * g + 0.168 * b, B = 0.272 * r + 0.534 * g + 0.131 * b;

        r = R; g = G; b = B;

      }

      else if (name === "invert") { r = 255 - r; g = 255 - g; b = 255 - b; }

      else if (name === "bright") { r += 45; g += 45; b += 45; }

      else if (name === "dark") { r -= 55; g -= 55; b -= 55; }

      else if (name === "contrast") { r = (r - 128) * 1.4 + 128; g = (g - 128) * 1.4 + 128; b = (b - 128) * 1.4 + 128; }

      else if (name === "warm") { r += 25; b -= 20; }

      else if (name === "cool") { r -= 20; b += 25; }

      p[i] = cl(r); p[i + 1] = cl(g); p[i + 2] = cl(b);

    }

    ctx.putImageData(d, 0, 0);

  }

  return c.toBuffer("image/jpeg", { quality: 0.92 });

}


// Pollinations এর watermark নিচ থেকে কেটে ফেলে

async function cropWatermark(buf) {

  try {

    const img = await loadImage(buf);

    const h = Math.round(img.height * 0.93);

    const c = createCanvas(img.width, h);

    c.getContext("2d").drawImage(img, 0, 0, img.width, h, 0, 0, img.width, h);

    return c.toBuffer("image/jpeg", { quality: 0.93 });

  } catch (e) { return buf; }

}


// ====== চাবি (Keys) — imagine.js এর মতো একই key বসাও, না থাকলে ফাঁকা রাখো ======

const KEYS = {

  cloudflare_id: "ece63855d255eb8eef2142c64da0fbd9",     // Cloudflare Account ID (dash.cloudflare.com এর ডানে/URL এ থাকে)

  cloudflare_token: "cfat_gi47jK1ad5xvL2sAaVjTwNVwFR05PkOyg2Z2YHmxaf3215f0",  // Workers AI API token

  huggingface: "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"        // HuggingFace token (hf_...)

};


async function hostImage(buf) {

  try {

    const FormData = require("form-data");

    const f = new FormData();

    f.append("reqtype", "fileupload");

    f.append("fileToUpload", buf, { filename: "a.jpg" });

    const r = await axios.post("https://catbox.moe/user/api.php", f, { headers: f.getHeaders(), timeout: 40000 });

    if (/^https?:/.test(String(r.data))) return String(r.data).trim();

  } catch (e) {}

  return null;

}


const isImg = (r) => String(r.headers["content-type"] || "").startsWith("image");


async function pPollinations(ctx, model) {

  const urls = [ctx.hosted, ctx.imgUrl].filter(Boolean);

  let err;

  for (const u of urls) {

    try {

      const url = "https://image.pollinations.ai/prompt/" + encodeURIComponent(ctx.prompt) +

        "?model=" + model + "&nologo=true&private=true&referrer=goatbot&seed=" + Math.floor(Math.random() * 1e6) +

        "&image=" + encodeURIComponent(u);

      const r = await axios.get(url, { responseType: "arraybuffer", timeout: 120000 });

      if (isImg(r)) return await cropWatermark(Buffer.from(r.data));

      err = new Error("ছবি আসেনি");

    } catch (e) { err = e; }

  }

  throw err;

}


async function pCloudflare(ctx) {

  if (!KEYS.cloudflare_id || !KEYS.cloudflare_token) throw new Error("key নেই");

  const r = await axios.post(

    `https://api.cloudflare.com/client/v4/accounts/${KEYS.cloudflare_id}/ai/run/@cf/runwayml/stable-diffusion-v1-5-img2img`,

    { prompt: ctx.prompt, image_b64: ctx.buf.toString("base64"), strength: 0.55, num_steps: 20 },

    { headers: { Authorization: "Bearer " + KEYS.cloudflare_token }, responseType: "arraybuffer", timeout: 90000 }

  );

  if (!isImg(r)) throw new Error("ছবি আসেনি");

  return Buffer.from(r.data);

}


async function pHuggingFace(ctx) {

  if (!KEYS.huggingface) throw new Error("key নেই");

  const r = await axios.post(

    "https://router.huggingface.co/hf-inference/models/timbrooks/instruct-pix2pix",

    { inputs: ctx.buf.toString("base64"), parameters: { prompt: ctx.prompt } },

    { headers: { Authorization: "Bearer " + KEYS.huggingface }, responseType: "arraybuffer", timeout: 90000 }

  );

  if (!isImg(r)) throw new Error("ছবি আসেনি");

  return Buffer.from(r.data);

}


// কোনো AI না চললেও কাজ করে: ছবি ঠিক রেখে প্রফেশনাল কালার-গ্রেডিং (শুধু canvas, key লাগে না)

async function cinematic(buf, prompt) {

  const img = await loadImage(buf);

  const want4k = /4k|8k|hd|enhance|ultra|dslr/i.test(prompt);

  const golden = /afternoon|sunset|sun|golden|warm|বিকাল|রোদ/i.test(prompt);

  const vivid = /colou?r|vivid|vibrant|রঙ/i.test(prompt);

  const paint = /water ?colou?r|paint|painting|জলরং/i.test(prompt);

  const sat = vivid ? 1.32 : 1.18;

  const sc = Math.min((want4k ? 2400 : 1600) / Math.max(img.width, img.height), 2.5);

  const w = Math.round(img.width * sc), h = Math.round(img.height * sc);

  const c = createCanvas(w, h), ctx = c.getContext("2d");

  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";

  ctx.drawImage(img, 0, 0, w, h);

  const cl = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

  const sc1 = (v) => { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * 0.45 + v * v * (3 - 2 * v) * 0.55; };

  const small = (src, f) => {

    const t = createCanvas(Math.max(1, Math.round(w / f)), Math.max(1, Math.round(h / f)));

    t.getContext("2d").drawImage(src, 0, 0, t.width, t.height);

    return t;

  };


  // 1) টোন কার্ভ + স্প্লিট-টোনিং (ছায়ায় টিল, আলোয় গরম) — সাদা হয়ে যাবে না

  let d = ctx.getImageData(0, 0, w, h), p = d.data;

  for (let i = 0; i < p.length; i += 4) {

    let r = p[i] / 255, g = p[i + 1] / 255, b = p[i + 2] / 255;

    const l = 0.299 * r + 0.587 * g + 0.114 * b;

    r = l + (r - l) * sat; g = l + (g - l) * sat; b = l + (b - l) * sat;

    r = sc1(r); g = sc1(g); b = sc1(b);

    const sh = Math.max(0, 1 - l * 2), hi = Math.max(0, l * 2 - 1);

    r += -0.03 * sh + (golden ? 0.06 : 0.03) * hi + (golden ? 0.025 : 0.01);

    g += 0.015 * sh + (golden ? 0.02 : 0.008) * hi;

    b += 0.045 * sh - (golden ? 0.05 : 0.025) * hi - (golden ? 0.02 : 0.005);

    p[i] = cl(r * 255); p[i + 1] = cl(g * 255); p[i + 2] = cl(b * 255);

  }

  ctx.putImageData(d, 0, 0);


  // 2) ক্ল্যারিটি (HDR-লুক) + হালকা শার্প

  const big = createCanvas(w, h), bctx = big.getContext("2d");

  bctx.imageSmoothingEnabled = true;

  bctx.drawImage(small(c, 8), 0, 0, w, h);

  const bp = bctx.getImageData(0, 0, w, h).data;

  const amt = want4k ? 0.55 : 0.35;

  d = ctx.getImageData(0, 0, w, h); p = d.data;

  for (let i = 0; i < p.length; i += 4) for (let k = 0; k < 3; k++) p[i + k] = cl(p[i + k] + amt * (p[i + k] - bp[i + k]));

  const o = Uint8ClampedArray.from(p);

  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) for (let k = 0; k < 3; k++) {

    const i = (y * w + x) * 4 + k;

    p[i] = cl(o[i] + 0.22 * (4 * o[i] - o[i - 4] - o[i + 4] - o[i - w * 4] - o[i + w * 4]));

  }

  ctx.putImageData(d, 0, 0);


  // 3) শুধু খুব উজ্জ্বল অংশে নরম গ্লো (bloom)

  const sb = small(c, 4), sbc = sb.getContext("2d");

  const sd = sbc.getImageData(0, 0, sb.width, sb.height), sp = sd.data;

  for (let i = 0; i < sp.length; i += 4) {

    const l = 0.299 * sp[i] + 0.587 * sp[i + 1] + 0.114 * sp[i + 2];

    const k = l > 205 ? (l - 205) / 50 : 0;

    sp[i] *= k; sp[i + 1] *= k; sp[i + 2] *= k;

  }

  sbc.putImageData(sd, 0, 0);

  ctx.globalCompositeOperation = "screen"; ctx.globalAlpha = 0.35;

  ctx.drawImage(small(sb, 3), 0, 0, w, h);

  ctx.globalAlpha = 1;


  // 4) বিকেলের সূর্যের আলো

  if (golden) {

    const g = ctx.createRadialGradient(w * 0.82, h * 0.1, 0, w * 0.82, h * 0.1, w * 0.5);

    g.addColorStop(0, "rgba(255,196,120,0.30)"); g.addColorStop(1, "rgba(255,196,120,0)");

    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

  }

  ctx.globalCompositeOperation = "source-over";


  // 5) ওয়াটার-কালার/পেইন্ট টাচ (লিখলে)

  if (paint) {

    const sm = small(c, 4), smc = sm.getContext("2d");

    const q = smc.getImageData(0, 0, sm.width, sm.height), qp = q.data;

    for (let i = 0; i < qp.length; i += 4) for (let k = 0; k < 3; k++) qp[i + k] = Math.min(255, Math.round(qp[i + k] / 28) * 28);

    smc.putImageData(q, 0, 0);

    ctx.globalAlpha = 0.35; ctx.drawImage(sm, 0, 0, w, h); ctx.globalAlpha = 1;

  }


  // 6) ভিগনেট

  const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.4, w / 2, h / 2, Math.max(w, h) * 0.8);

  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.35)");

  ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);

  return c.toBuffer("image/jpeg", { quality: 0.95 });

}


async function aiEdit(imgUrl, rawPrompt) {

  const prompt = rawPrompt.slice(0, 350);

  const src = await axios.get(imgUrl, { responseType: "arraybuffer", timeout: 30000 });

  const buf = Buffer.from(src.data);

  const ctx = { imgUrl, buf, prompt, hosted: await hostImage(buf) };

  const chain = [

    ["Pollinations-kontext", () => pPollinations(ctx, "kontext")],

    ["Cloudflare", () => pCloudflare(ctx)],

    ["HuggingFace", () => pHuggingFace(ctx)]

  ];

  const errs = [];

  for (const [name, fn] of chain) {

    try { return { img: await fn(), note: "✅ এডিট হয়ে গেছে (" + name + ")" }; }

    catch (e) { errs.push(name + ": " + (e.response ? "HTTP " + e.response.status : e.message)); }

  }

  if (/cinematic|enhance|4k|dslr|colou?r|vibe|sun|gfx|realistic|premium|রঙ|সুন্দর/i.test(rawPrompt)) {

    return { img: await cinematic(buf, rawPrompt), note: "✅ সিনেমাটিক গ্রেডিং দিয়ে এডিট হয়েছে\n(ফ্রি AI সার্ভার ছবি নিচ্ছে না, তাই তোমার ছবি ঠিক রেখে কালার-গ্রেড/গ্লো/শার্প দিয়েছি)" };

  }

  throw new Error(errs.join(" | "));

}


function getPhotoUrl(event) {

  const pick = (list) => (list || []).find((a) => a.type === "photo" || a.type === "animated_image");

  const a = pick(event.messageReply && event.messageReply.attachments) || pick(event.attachments);

  return a ? a.url : null;

}


module.exports = {

  config: {

    name: "edit",

    version: "1.2",

    author: "Zihad",

    countDown: 15,

    role: 0,

    shortDescription: { en: "ছবি এডিট করো (AI + ফিল্টার)" },

    longDescription: { en: "ছবিতে রিপ্লাই দিয়ে যা লিখবে সেভাবে AI ছবি এডিট করবে, অথবা সরাসরি ফিল্টার দেবে" },

    category: "image",

    guide: { en: "ছবিতে রিপ্লাই দিয়ে:\n{p}edit <যা বদলাতে চাও>  → AI এডিট\n{p}edit <filter>  → ফিল্টার\n{p}edit list  → সব ফিল্টার" }

  },


  onStart: async function ({ message, event, args }) {

    const first = (args[0] || "").toLowerCase();


    if (first === "list" || !args.length) {

      const list = Object.entries(FILTERS).map(([k, v]) => `• ${k} — ${v}`).join("\n");

      return message.reply("🎨 ফিল্টার:\n" + list + "\n\n✍ AI এডিট: ছবিতে রিপ্লাই দিয়ে লেখো\nedit চুলের রঙ লাল করো");

    }


    const imgUrl = getPhotoUrl(event);

    if (!imgUrl) return message.reply("📷 আগে একটা ছবিতে রিপ্লাই দাও, তারপর edit লেখো।");


    const wait = await message.reply("⏳ এডিট হচ্ছে...");

    const file = path.join(__dirname, "tmp", `edit_${Date.now()}.jpg`);

    try {

      await fs.ensureDir(path.dirname(file));

      let out, caption;


      if (FILTERS[first] && args.length === 1) {

        const src = await axios.get(imgUrl, { responseType: "arraybuffer", timeout: 30000 });

        out = await applyFilter(Buffer.from(src.data), first);

        caption = `✅ ${FILTERS[first]} ফিল্টার`;

      } else {

        const prompt = await toEnglish(args.join(" "));

        const res = await aiEdit(imgUrl, prompt);

        out = res.img;

        caption = res.note;

      }


      await fs.writeFile(file, out);

      await message.reply({ body: caption, attachment: fs.createReadStream(file) });

    } catch (e) {

      const why = e.response ? `HTTP ${e.response.status}` : e.message;

      await message.reply("❌ এডিট করা গেল না [edit v1.2]\n" + why);

    } finally {

      try { await message.unsend(wait.messageID); } catch (e) {}

      fs.remove(file).catch(() => {});

    }

  }

};