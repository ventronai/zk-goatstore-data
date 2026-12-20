module.exports = {
  config: {
    name: "slot",
    aliases: ["spin"],
    version: "1.9",
    author: "Anik Islam Sadik",
    countDown: 3,
    role: 0,
    description: "💖 Ultra-stylish love slot machine",
    category: "game",
    guide: { en: "Use: {pn} [bet amount]" }
  },

  onStart: async function ({ message, event, args, usersData }) {
    const { senderID } = event;
    const bet = parseInt(args[0]);

    const formatMoney = (amount) => {
      if (isNaN(amount)) return "💲0";
      amount = Number(amount);
      const scales = [
        { value: 1e15, s: 'Q', c: '🌈' },
        { value: 1e12, s: 'T', c: '✨' },
        { value: 1e9, s: 'B', c: '💎' },
        { value: 1e6, s: 'M', c: '💰' },
        { value: 1e3, s: 'k', c: '💵' }
      ];
      const sc = scales.find(x => amount >= x.value);
      return sc ? `${sc.c}${(amount / sc.value).toFixed(2)}${sc.s}` : `💲${amount.toLocaleString()}`;
    };

    if (isNaN(bet) || bet <= 0) return message.reply("⚠️ 𝗘𝗥𝗥𝗢𝗥: Please enter a valid bet amount! (Ex: slots 100)");

    const user = await usersData.get(senderID);
    if (user.money < bet) return message.reply(`❌ 𝗜𝗡𝗦𝗨𝗙𝗙𝗜𝗖𝗜𝗘𝗡𝗧 𝗙𝗨𝗡𝗗𝗦: You need ${formatMoney(bet - user.money)} more to play!`);

    const symbols = [
      { e: "💖", w: 30 }, { e: "💘", w: 25 }, { e: "💝", w: 20 },
      { e: "💞", w: 15 }, { e: "💓", w: 7 }, { e: "💎", w: 3 }
    ];

    const roll = () => {
      const tot = symbols.reduce((s, x) => s + x.w, 0);
      let r = Math.random() * tot;
      for (const x of symbols) {
        if (r < x.w) return x.e;
        r -= x.w;
      }
      return symbols[0].e;
    };

    const [s1, s2, s3] = [roll(), roll(), roll()];
    let winnings = 0, outcome, winType = "", bonus = "";

    if (s1 === "💎" && s2 === "💎" && s3 === "💎") {
      winnings = bet * 10;
      outcome = "🔥 𝗨𝗟𝗧𝗜𝗠𝗔𝗧𝗘 𝗗𝗜𝗔𝗠𝗢𝗡𝗗 𝗝𝗔𝗖𝗞𝗣𝗢𝗧!";
      winType = "👑 𝗟𝗘𝗚𝗘𝗡𝗗𝗔𝗥𝗬 𝗪𝗜𝗡";
      bonus = "🎆 +3% Balance Bonus Added!";
      await usersData.set(senderID, { money: user.money * 1.03 });
    } else if (s1 === s2 && s2 === s3) {
      winnings = bet * 5;
      outcome = "🌟 𝗝𝗔𝗖𝗞𝗣𝗢𝗧! 3 Matching Hearts!";
      winType = "💎 𝗕𝗜𝗚 𝗪𝗜𝗡";
    } else if (s1 === s2 || s2 === s3 || s1 === s3) {
      winnings = bet * 2;
      outcome = "✨ 2 Matching Hearts!";
      winType = "⚡ 𝗚𝗢𝗢𝗗 𝗪𝗜𝗡";
    } else if (Math.random() < 0.5) {
      winnings = bet * 1.5;
      outcome = "🎯 Lucky Love Spin Win!";
      winType = "🍀 𝗦𝗠𝗔𝗟𝗟 𝗪𝗜𝗡";
    } else {
      winnings = -bet;
      outcome = "💔 Heartbroken! Better Luck Next Time!";
      winType = "☠️ 𝗟𝗢𝗦𝗦";
    }

    await usersData.set(senderID, { money: user.money + winnings });
    const finalBal = user.money + winnings;

    const slotBox = `╭────────────────╮\n│  💝 [ ${s1} ✦ ${s2} ✦ ${s3} ] 💝  │\n╰────────────────╯`;
    const resText = winnings >= 0 ? `🟢 🏆 𝗪𝗢𝗡: +${formatMoney(winnings)}` : `🔴 💸 𝗟𝗢𝗦𝗧: -${formatMoney(bet)}`;

    return message.reply(`${slotBox}\n\n🎯 ${outcome}\n${winType ? `🔥 ${winType}\n` : ""}${bonus ? `${bonus}\n` : ""}\n${resText}\n💳 𝗕𝗔𝗟𝗔𝗡𝗖𝗘: ${formatMoney(finalBal)}`);
  }
};
