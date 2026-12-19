// code from goatstore
// api: https://store.agi.bd

module.exports = {
  config: {
    name: "slot2",
    version: "1.0.0",
    author: "Abir",
    countDown: 3,
    role: 0,
    shortDescription: "Emoji slot game",
    description: "Play a fun emoji slot game",
    category: "game",
    guide: "{prefix}slot2"
  },

  onStart: async function ({ message }) {
    const slots = ["🍒", "🍋", "🍇", "🍉", "⭐", "💎", "7️⃣"];

    const spin = () =>
      slots[Math.floor(Math.random() * slots.length)];

    const a = spin();
    const b = spin();
    const c = spin();

    let result;
    let reward;

    if (a === b && b === c) {
      result = "🎉 JACKPOT! তিনটিই মিলে গেছে!";
      reward = "🏆 Grand Win!";
    } else if (a === b || b === c || a === c) {
      result = "✨ Nice! দুটি emoji মিলেছে!";
      reward = "🥈 Small Win!";
    } else {
      result = "😅 এবার মেলেনি! আবার চেষ্টা করো।";
      reward = "🎮 Try Again!";
    }

    return message.reply(
      "🎰 ═══ SLOT MACHINE ═══ 🎰\n\n" +
      `       ${a} │ ${b} │ ${c}\n\n` +
      `${result}\n` +
      `${reward}\n\n` +
      "🎲 Thanks for playing!"
    );
  }
};
