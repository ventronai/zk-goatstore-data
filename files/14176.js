// code from goatstore
// api: https://store.agi.bd
module.exports = {
  config: {
    name: "hentai2",
    version: "1.0.0",
    author: "Siegfried Sama",
    countDown: 3,
    role: 2,
    shortDescription: {
      en: "Random hentai gifs"
    },
    description: {
      en: "bawal sa inosente - Send random hentai gifs"
    },
    category: "nsfw",
    guide: {
      en: "{pn}"
    }
  },

  onStart: async function ({ message }) {
    const links = [
      "https://i.postimg.cc/nLTYtNx7/gsapmq496sv81.gif",
      "https://i.postimg.cc/rwW1f2qf/detail-3.gif",
      "https://i.postimg.cc/dQLWc1v1/detail-2.gif",
      "https://i.postimg.cc/3RWZhLs6/detail-1.gif",
      "https://i.postimg.cc/T2zc8JC7/detail.gif",
      "https://i.postimg.cc/y8VcBQ9P/7F1.gif",
      "https://i.postimg.cc/j5Krk7BL/19.gif"
    ];

    const randomLink = links[Math.floor(Math.random() * links.length)];

    try {
      const stream = await global.utils.getStreamFromURL(randomLink);
      return message.reply({
        body: "ugh 😋",
        attachment: stream
      });
    } catch (err) {
      console.error(err);
      return message.reply("GIF পাঠাতে সমস্যা হয়েছে। আবার চেষ্টা করো।");
    }
  }
};
