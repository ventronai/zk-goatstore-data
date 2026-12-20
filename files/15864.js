// code from goatstore
// api: https://store.agi.bd

"use strict";

// ============================================
// GOATBOT V2 - PREMIUM HUMAN CANVAS 2D
// Author: Si Fat
// ============================================

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

let Canvas = null;

try {
  Canvas = require("canvas");
} catch (e) {
  Canvas = null;
}

// ============================================
// COMMAND CONFIG
// ============================================

module.exports = {
  config: {
    name: "m",
    aliases: ["man", "human"],
    version: "4.0.0",
    author: "Si Fat",
    countDown: 5,
    role: 0,
    shortDescription: "Premium Canvas character",
    longDescription: "Generate a detailed human illustration",
    category: "image"
  },

  onStart: async function ({ message }) {

    if (!Canvas) {
      return message.reply(
        "❌ Canvas is not available in this environment."
      );
    }

    const { createCanvas } = Canvas;

    const W = 1200;
    const H = 1600;

    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext("2d");

    // ========================================
    // HELPERS
    // ========================================

    function gradient(x1, y1, x2, y2, colors) {
      const g = ctx.createLinearGradient(x1, y1, x2, y2);

      colors.forEach((c, i) => {
        g.addColorStop(i / (colors.length - 1), c);
      });

      return g;
    }

    function ellipse(x, y, rx, ry, color) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }

    function path(points, color, stroke, width = 3) {
      ctx.beginPath();

      ctx.moveTo(points[0][0], points[0][1]);

      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i][0], points[i][1]);
      }

      ctx.closePath();

      if (color) {
        ctx.fillStyle = color;
        ctx.fill();
      }

      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.stroke();
      }
    }

    function roundRect(x, y, w, h, r, color) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();

      ctx.fillStyle = color;
      ctx.fill();
    }

    function line(x1, y1, x2, y2, color, width) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.stroke();
    }

    // ========================================
    // BACKGROUND
    // ========================================

    ctx.fillStyle = gradient(0, 0, W, H, [
      "#062B67",
      "#087ACD",
      "#0756A9",
      "#061B49"
    ]);

    ctx.fillRect(0, 0, W, H);

    // Background spotlight
    const light = ctx.createRadialGradient(
      600, 650, 60,
      600, 650, 750
    );

    light.addColorStop(0, "rgba(0,220,255,0.75)");
    light.addColorStop(0.55, "rgba(0,130,255,0.2)");
    light.addColorStop(1, "rgba(0,0,30,0)");

    ctx.fillStyle = light;
    ctx.fillRect(0, 0, W, H);

    // Circular halo
    ctx.save();

    ctx.shadowColor = "#36DCFF";
    ctx.shadowBlur = 35;

    ctx.beginPath();
    ctx.arc(600, 690, 420, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(110,230,255,0.85)";
    ctx.lineWidth = 12;
    ctx.stroke();

    ctx.restore();

    ctx.beginPath();
    ctx.arc(600, 690, 395, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 3;
    ctx.stroke();

    // ========================================
    // FLOOR
    // ========================================

    const floor = ctx.createRadialGradient(
      600, 1480, 30,
      600, 1480, 430
    );

    floor.addColorStop(0, "rgba(0,225,255,0.6)");
    floor.addColorStop(1, "rgba(0,0,0,0)");

    ctx.fillStyle = floor;
    ctx.fillRect(100, 1250, 1000, 350);

    // Ground shadow
    ellipse(600, 1485, 340, 48, "rgba(0,10,40,0.45)");

    // ========================================
    // LEGS
    // ========================================

    // Left leg
    path([
      [425, 1020],
      [590, 1020],
      [570, 1430],
      [535, 1470],
      [410, 1450],
      [405, 1370]
    ], gradient(410, 1000, 580, 1450, [
      "#101A30",
      "#202E4B",
      "#10192B"
    ]));

    // Right leg
    path([
      [610, 1020],
      [775, 1020],
      [795, 1370],
      [785, 1450],
      [660, 1470],
      [625, 1430]
    ], gradient(610, 1000, 780, 1450, [
      "#17233D",
      "#263553",
      "#10192B"
    ]));

    // Trouser details
    line(485, 1110, 465, 1400, "rgba(120,150,200,0.12)", 8);
    line(710, 1110, 740, 1400, "rgba(120,150,200,0.12)", 8);

    line(420, 1405, 530, 1418, "#34425E", 9);
    line(670, 1418, 785, 1405, "#34425E", 9);

    // ========================================
    // SHOES
    // ========================================

    // Left shoe
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.4)";
    ctx.shadowBlur = 20;

    ellipse(450, 1475, 110, 55, "#080F20");
    ellipse(450, 1498, 112, 18, "#E8F5FF");

    ctx.restore();

    // Right shoe
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.4)";
    ctx.shadowBlur = 20;

    ellipse(750, 1475, 110, 55, "#080F20");
    ellipse(750, 1498, 112, 18, "#E8F5FF");

    ctx.restore();

    // Shoe highlights
    line(385, 1460, 435, 1445, "#6A7898", 5);
    line(685, 1445, 735, 1460, "#6A7898", 5);

    line(405, 1480, 480, 1480, "#A8C7E9", 3);
    line(705, 1480, 780, 1480, "#A8C7E9", 3);

    // ========================================
    // NECK
    // ========================================

    roundRect(
      510, 405, 180, 180, 45,
      "#D98D68"
    );

    // Neck shadow
    ellipse(600, 535, 90, 45, "rgba(110,50,45,0.22)");

    // ========================================
    // EARS
    // ========================================

    ellipse(390, 300, 52, 76, "#F1A47F");
    ellipse(810, 300, 52, 76, "#F1A47F");

    ellipse(395, 305, 25, 43, "#D98165");
    ellipse(805, 305, 25, 43, "#D98165");

    // ========================================
    // FACE
    // ========================================

    ctx.save();

    ctx.shadowColor = "rgba(0,0,0,0.15)";
    ctx.shadowBlur = 25;

    ctx.beginPath();
    ctx.moveTo(405, 180);
    ctx.quadraticCurveTo(600, 75, 795, 180);
    ctx.lineTo(790, 370);
    ctx.quadraticCurveTo(780, 500, 600, 540);
    ctx.quadraticCurveTo(420, 500, 410, 370);
    ctx.closePath();

    ctx.fillStyle = gradient(400, 200, 800, 500, [
      "#FFD0A5",
      "#F5B18A",
      "#DE946F"
    ]);

    ctx.fill();

    ctx.restore();

    // Face side highlights
    ellipse(440, 350, 20, 95, "rgba(255,215,175,0.22)");
    ellipse(760, 350, 20, 95, "rgba(160,75,60,0.10)");

    // ========================================
    // HAIR
    // ========================================

    ctx.save();

    ctx.shadowColor = "rgba(0,0,0,0.3)";
    ctx.shadowBlur = 18;

    ctx.beginPath();
    ctx.moveTo(400, 320);
    ctx.quadraticCurveTo(365, 120, 510, 95);
    ctx.quadraticCurveTo(700, 20, 795, 145);
    ctx.quadraticCurveTo(840, 205, 805, 345);
    ctx.lineTo(780, 205);
    ctx.quadraticCurveTo(650, 255, 475, 190);
    ctx.lineTo(430, 360);
    ctx.closePath();

    ctx.fillStyle = "#10182D";
    ctx.fill();

    ctx.restore();

    // Hair shine
    ctx.beginPath();
    ctx.moveTo(435, 160);
    ctx.quadraticCurveTo(530, 65, 680, 105);
    ctx.quadraticCurveTo(745, 120, 765, 175);

    ctx.strokeStyle = "#364C75";
    ctx.lineWidth = 12;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(485, 140);
    ctx.quadraticCurveTo(600, 90, 700, 125);

    ctx.strokeStyle = "rgba(130,170,220,0.25)";
    ctx.lineWidth = 7;
    ctx.stroke();

    // ========================================
    // EYEBROWS
    // ========================================

    line(470, 280, 540, 270, "#27212A", 15);
    line(660, 270, 730, 280, "#27212A", 15);

    // ========================================
    // EYES
    // ========================================

    ellipse(505, 330, 19, 25, "#181721");
    ellipse(695, 330, 19, 25, "#181721");

    ellipse(511, 321, 6, 8, "#FFFFFF");
    ellipse(701, 321, 6, 8, "#FFFFFF");

    // ========================================
    // NOSE
    // ========================================

    line(600, 335, 580, 410, "#C47B60", 9);
    line(580, 410, 612, 420, "#C47B60", 9);

    // ========================================
    // SMILE
    // ========================================

    ctx.beginPath();
    ctx.moveTo(550, 465);
    ctx.quadraticCurveTo(600, 500, 650, 465);

    ctx.strokeStyle = "#994D4D";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.stroke();

    // ========================================
    // SHIRT BODY
    // ========================================

    path([
      [465, 555],
      [535, 525],
      [600, 555],
      [665, 525],
      [735, 555],
      [820, 640],
      [775, 1040],
      [425, 1040],
      [380, 640]
    ], gradient(400, 530, 800, 1050, [
      "#08275D",
      "#174A9C",
      "#103775",
      "#092453"
    ]));

    // Shirt side shading
    path([
      [465, 560],
      [420, 650],
      [440, 1000],
      [485, 1020],
      [520, 600]
    ], "rgba(0,10,45,0.24)");

    path([
      [735, 560],
      [780, 650],
      [760, 1000],
      [715, 1020],
      [680, 600]
    ], "rgba(0,10,45,0.24)");

    // ========================================
    // ARMS
    // ========================================

    // Left arm
    ctx.beginPath();
    ctx.moveTo(390, 620);
    ctx.lineTo(330, 780);
    ctx.lineTo(375, 925);
    ctx.quadraticCurveTo(390, 970, 435, 950);
    ctx.lineTo(470, 890);
    ctx.lineTo(430, 710);
    ctx.closePath();

    ctx.fillStyle = gradient(330, 600, 450, 950, [
      "#FFD0A5",
      "#F3A77E",
      "#D98768"
    ]);

    ctx.fill();

    // Right arm
    ctx.beginPath();
    ctx.moveTo(810, 620);
    ctx.lineTo(870, 780);
    ctx.lineTo(825, 925);
    ctx.quadraticCurveTo(810, 970, 765, 950);
    ctx.lineTo(730, 890);
    ctx.lineTo(770, 710);
    ctx.closePath();

    ctx.fillStyle = gradient(750, 600, 870, 950, [
      "#FFD0A5",
      "#F3A77E",
      "#D98768"
    ]);

    ctx.fill();

    // ========================================
    // SHIRT SLEEVES
    // ========================================

    path([
      [465, 555],
      [390, 590],
      [350, 730],
      [445, 780],
      [490, 650]
    ], "#10366E");

    path([
      [735, 555],
      [810, 590],
      [850, 730],
      [755, 780],
      [710, 650]
    ], "#10366E");

    // Sleeve seams
    line(370, 720, 445, 755, "#5279B2", 5);
    line(755, 755, 830, 720, "#5279B2", 5);

    // ========================================
    // SHIRT COLLAR
    // ========================================

    path([
      [525, 535],
      [600, 610],
      [675, 535],
      [650, 520],
      [600, 570],
      [550, 520]
    ], "#D8F0FF");

    path([
      [540, 535],
      [600, 600],
      [660, 535],
      [640, 530],
      [600, 575],
      [560, 530]
    ], "#16417D");

    // ========================================
    // CENTER STRIPE
    // ========================================

    line(600, 590, 600, 1030, "#BFEAFF", 8);

    // ========================================
    // WRISTWATCH
    // ========================================

    roundRect(812, 840, 48, 55, 12, "#141C2B");

    ctx.beginPath();
    ctx.arc(836, 867, 18, 0, Math.PI * 2);
    ctx.fillStyle = "#293C5D";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(836, 867, 12, 0, Math.PI * 2);
    ctx.strokeStyle = "#80DFFF";
    ctx.lineWidth = 3;
    ctx.stroke();

    // ========================================
    // POCKET DETAILS
    // ========================================

    line(430, 990, 555, 990, "rgba(150,190,240,0.22)", 4);
    line(645, 990, 770, 990, "rgba(150,190,240,0.22)", 4);

    // ========================================
    // FINAL LIGHTING
    // ========================================

    const shine = ctx.createLinearGradient(
      300, 0, 900, 0
    );

    shine.addColorStop(0, "rgba(255,255,255,0)");
    shine.addColorStop(0.5, "rgba(255,255,255,0.08)");
    shine.addColorStop(1, "rgba(255,255,255,0)");

    ctx.fillStyle = shine;
    ctx.fillRect(300, 100, 600, 1400);

    // ========================================
    // IMAGE EXPORT
    // ========================================

    const dir = path.join(__dirname, "human_canvas_cache");

    let file;
    let stream;

    try {
      fs.mkdirSync(dir, { recursive: true });

      file = path.join(
        dir,
        crypto.randomBytes(10).toString("hex") + ".png"
      );

      fs.writeFileSync(
        file,
        canvas.toBuffer("image/png")
      );

      stream = fs.createReadStream(file);

      await message.reply({
        body: "🎨 Premium Human Character | Canvas 2D",
        attachment: stream
      });

    } catch (err) {
      return message.reply(
        "❌ Image generation error: " + err.message
      );

    } finally {
      if (stream) stream.destroy();

      if (file) {
        setTimeout(() => {
          try {
            if (fs.existsSync(file)) {
              fs.unlinkSync(file);
            }
          } catch (e) {}
        }, 30000);
      }
    }
  }
};