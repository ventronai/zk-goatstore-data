// code from goatstore
// api: https://store.agi.bd
const { createCanvas, loadImage, registerFont } = require("canvas");
const fs = require("fs-extra");
const path = require("path");

module.exports = {
  config: {
    name: "baccha",
    version: "1.0",
    author: "Mehedi-saito",
    countDown: 5,
    role: 0,
    shortDescription: "Baccha meme generator",
    longDescription: "Generates a baccha meme with the replied/mentioned user's avatar placed on the baby's hand",
    category: "fun",
    guide: {
      en: "{pn} reply to someone's message or mention them\nExample: {pn} @Someone"
    }
  },

  onStart: async function ({ api, event, usersData, message }) {
    const { threadID, messageID, senderID, type, messageReply, mentions } = event;

    let targetID;

    if (type === "message_reply") {
      targetID = messageReply.senderID;
    } else if (mentions && Object.keys(mentions).length > 0) {
      targetID = Object.keys(mentions)[0];
    }

    if (!targetID) {
      return message.reply(
        "❌ Please reply to someone's message or mention them to use this command."
      );
    }

    if (targetID === senderID) {
      return message.reply("❌ You can't use this command on yourself.");
    }

    try {
      const templateUrl = "https://drive.google.com/uc?export=download&id=17zbUhdPSJ-f1Y-bpbfWtjF_f6B1HxePY";

      const avatarTargetUrl = `https://graph.facebook.com/${targetID}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;

      const [template, avatarTarget] = await Promise.all([
        loadImage(templateUrl),
        loadImage(avatarTargetUrl)
      ]);

      // Canvas size matching original image (480 x 600)
      const canvas = createCanvas(480, 600);
      const ctx = canvas.getContext("2d");

      // Draw background template
      ctx.drawImage(template, 0, 0, 480, 600);

      // Draw avatar in circle function
      const drawAvatarInCircle = (img, cx, cy, radius) => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(
          img,
          cx - radius,
          cy - radius,
          radius * 2,
          radius * 2
        );
        ctx.restore();
      };

      // White border around avatar
      const drawCircleBorder = (cx, cy, radius) => {
        ctx.beginPath();
        ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 4;
        ctx.stroke();
      };

      // Position of the baby's open hand/palm
      // cx = 185, cy = 520, radius = 90 (bigger)
      const cx = 185;
      const cy = 520;
      const radius = 90;

      // Draw border then avatar
      drawCircleBorder(cx, cy, radius);
      drawAvatarInCircle(avatarTarget, cx, cy, radius);

      // Top text: "amar baccha ta betha paiche🥹🍼"
      const text = "amar baccha ta betha paiche🥹🍼";
      ctx.font = "bold 22px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";

      // Text shadow for better visibility
      ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
      ctx.fillText(text, 241, 12);

      // Main text (white)
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(text, 240, 10);

      // Black outline for text
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 2;
      ctx.strokeText(text, 240, 10);

      const cacheDir = path.join(__dirname, "cache");
      await fs.ensureDir(cacheDir);
      const filePath = path.join(cacheDir, `baccha_${senderID}.png`);
      await fs.writeFile(filePath, canvas.toBuffer("image/png"));

      await message.reply({
        body: "Bacchar dukkhe kadi😭🍼",
        attachment: fs.createReadStream(filePath)
      });

      fs.unlink(filePath, () => {});
    } catch (err) {
      console.error("[BACCHA ERROR]", err);
      return message.reply("❌ Failed to generate the image. Please try again.");
    }
  }
};
