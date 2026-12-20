// code from goatstore
// api: https://store.agi.bd
const fs = require("fs-extra");
const path = require("path");

const DATA_FILE = path.join(__dirname, "autoreact.json");

// ==========================
// Load saved status
// ==========================
let autoReactEnabled = true;

try {
  if (fs.existsSync(DATA_FILE)) {
    const data = fs.readJsonSync(DATA_FILE);

    if (typeof data.enabled === "boolean") {
      autoReactEnabled = data.enabled;
    }
  }
} catch (e) {
  autoReactEnabled = true;
}

// ==========================
// Save status
// ==========================
function saveStatus() {
  try {
    fs.writeJsonSync(
      DATA_FILE,
      {
        enabled: autoReactEnabled
      },
      { spaces: 2 }
    );
  } catch (e) {
    console.error("AutoReact save error:", e);
  }
}

module.exports = {
  config: {
    name: "autoreact",
    version: "5.0.0",
    author: "𝐀𝐒𝐈𝐅 𝐁𝐁𝐘",
    role: 1,
    category: "system",

    shortDescription: "Auto react on/off",
    longDescription:
      "Automatically reacts to messages based on emoji and text triggers.",

    guide: {
      en:
        "{pn} on - Turn AutoReact on" +
        "\n{pn} off - Turn AutoReact off" +
        "\n{pn} status - Check AutoReact status"
    }
  },

  // ==========================
  // COMMAND
  // ==========================
  onStart: async function ({ args, message }) {
    const action = (args[0] || "").toLowerCase();

    // --------------------------
    // ON
    // --------------------------
    if (action === "on") {
      if (autoReactEnabled) {
        return message.reply(
          "╭━━━〔 🤖 AUTOREACT 〕━━━╮\n" +
          "┃\n" +
          "┃ ✅ AutoReact is already ON.\n" +
          "┃\n" +
          "╰━━━━━━━━━━━━━━━━━━━━╯"
        );
      }

      autoReactEnabled = true;
      saveStatus();

      return message.reply(
        "╭━━━〔 🤖 AUTOREACT 〕━━━╮\n" +
        "┃\n" +
        "┃ ✅ AutoReact has been turned ON.\n" +
        "┃\n" +
        "┃ ⚡ Automatic reactions are active.\n" +
        "┃\n" +
        "╰━━━━━━━━━━━━━━━━━━━━╯"
      );
    }

    // --------------------------
    // OFF
    // --------------------------
    if (action === "off") {
      if (!autoReactEnabled) {
        return message.reply(
          "╭━━━〔 🤖 AUTOREACT 〕━━━╮\n" +
          "┃\n" +
          "┃ ❌ AutoReact is already OFF.\n" +
          "┃\n" +
          "╰━━━━━━━━━━━━━━━━━━━━╯"
        );
      }

      autoReactEnabled = false;
      saveStatus();

      return message.reply(
        "╭━━━〔 🤖 AUTOREACT 〕━━━╮\n" +
        "┃\n" +
        "┃ ❌ AutoReact has been turned OFF.\n" +
        "┃\n" +
        "┃ 💤 Automatic reactions are disabled.\n" +
        "┃\n" +
        "╰━━━━━━━━━━━━━━━━━━━━╯"
      );
    }

    // --------------------------
    // STATUS
    // --------------------------
    if (action === "status") {
      return message.reply(
        "╭━━━〔 🤖 AUTOREACT STATUS 〕━━━╮\n" +
        "┃\n" +
        `┃ Status: ${autoReactEnabled ? "🟢 ON" : "🔴 OFF"}\n` +
        "┃\n" +
        "╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯"
      );
    }

    // --------------------------
    // INVALID
    // --------------------------
    return message.reply(
      "╭━━━〔 🤖 AUTOREACT 〕━━━╮\n" +
      "┃\n" +
      "┃ Usage:\n" +
      "┃ • autoreact on\n" +
      "┃ • autoreact off\n" +
      "┃ • autoreact status\n" +
      "┃\n" +
      "╰━━━━━━━━━━━━━━━━━━━━╯"
    );
  },

  // ==========================
  // AUTO REACTION
  // ==========================
  onChat: async function ({ api, event }) {
    try {
      // ❌ AutoReact OFF হলে কিছু করবে না
      if (!autoReactEnabled) return;

      const {
        messageID,
        body,
        senderID,
        threadID
      } = event;

      if (!messageID || !body) return;

      // ❌ নিজের / বটের মেসেজে react না
      if (senderID === api.getCurrentUserID()) return;

      // ==========================
      // Cooldown
      // ==========================
      global.__autoReactCooldown ??= {};

      if (
        global.__autoReactCooldown[threadID] &&
        Date.now() - global.__autoReactCooldown[threadID] < 2500
      ) {
        return;
      }

      global.__autoReactCooldown[threadID] = Date.now();

      const text = body.toLowerCase();
      let react = null;

      // ==========================
      // Emoji Categories
      // ==========================
      const categories = [
        {
          e: ["😂", "🤣", "😆", "😄", "😁"],
          r: "😆"
        },
        {
          e: ["😭", "😢", "🥺", "💔"],
          r: "😢"
        },
        {
          e: ["❤️", "💖", "💘", "🥰", "😍"],
          r: "❤️"
        },
        {
          e: ["😡", "🤬"],
          r: "😡"
        },
        {
          e: ["😮", "😱", "😲"],
          r: "😮"
        },
        {
          e: ["😎", "🔥", "💯"],
          r: "😎"
        },
        {
          e: ["👍", "👌", "🙏"],
          r: "👍"
        },
        {
          e: ["🎉", "🥳"],
          r: "🎉"
        }
      ];

      // ==========================
      // Text Triggers
      // ==========================
      const texts = [
        {
          k: ["haha", "lol", "moja", "xd"],
          r: "😆"
        },
        {
          k: ["sad", "kharap", "mon kharap", "cry"],
          r: "😢"
        },
        {
          k: ["love", "valobasi", "miss"],
          r: "❤️"
        },
        {
          k: ["rag", "angry", "rage"],
          r: "😡"
        },
        {
          k: ["wow", "omg"],
          r: "😮"
        },
        {
          k: ["ok", "yes", "okay", "hmm"],
          r: "👍"
        }
      ];

      // ==========================
      // Emoji Check
      // ==========================
      for (const category of categories) {
        if (category.e.some(x => text.includes(x))) {
          react = category.r;
          break;
        }
      }

      // ==========================
      // Text Check
      // ==========================
      if (!react) {
        for (const trigger of texts) {
          if (trigger.k.some(x => text.includes(x))) {
            react = trigger.r;
            break;
          }
        }
      }

      // ❌ Nothing matched
      if (!react) return;

      // ==========================
      // Human-like Delay
      // ==========================
      await new Promise(resolve => setTimeout(resolve, 800));

      // ==========================
      // Final Reaction
      // ==========================
      api.setMessageReaction(react, messageID);

    } catch (error) {
      // Prevent bot crash from reaction errors
    }
  }
};
