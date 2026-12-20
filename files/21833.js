const axios = require("axios");

const baseApiUrl = async () => {
	const base = await axios.get(
		"https://raw.githubusercontent.com/mahmudx7/HINATA/main/baseApiUrl.json"
	);
	return base.data.mahmud;
};

module.exports = {
	config: {
		name: "freefire",
		aliases: ["ffqz", "ffgame", "ffquiz", "ff"],
		version: "1.8",
		author: "ajmaul",
		countDown: 10,
		role: 0,
		description: {
			bn: "ফ্রি ফায়ার ক্যারেক্টার দেখে নাম অনুমান করার খেলা",
			en: "Guess the Free Fire character name by looking at the image",
			vi: "Đoán tên nhân vật Free Fire bằng cách nhìn vào hình ảnh"
		},
		category: "game",
		guide: {
			bn: '   {pn}: গেমটি শুরু করতে লিখুন',
			en: '   {pn}: Type to start the game',
			vi: '   {pn}: Nhập để bắt đầu trò chơi'
		}
	},

	langs: {
		bn: {
			start: "একটি ফ্রি ফায়ার ক্যারেক্টার এসেছে! নাম বলতে পারো বেবি?",
			correct: "✅ | একদম সঠিক উত্তর বেবি!\n\nতুমি জিতেছো %1 কয়েন এবং %2 এক্সপি।",
			wrong: "❌ | উত্তরটি ভুল হয়েছে বেবি!\n\n🔥 সঠিক উত্তর ছিল: %1",
			notYour: "× বেবি, এটি তোমার জন্য নয়! নিজের জন্য গেম শুরু করো। >🐸",
			error: "× সমস্যা হয়েছে: %1। প্রয়োজনে Contact MahMUD।"
		},
		en: {
			start: "A random Free Fire character has appeared! Guess the name.",
			correct: "✅ | Correct answer, baby!\n\nYou have earned %1 coins and %2 exp.",
			wrong: "❌ | Wrong Answer, baby!\n\nThe Correct answer was: %1",
			notYour: "× This is not your game, baby! >🐸",
			error: "× API error: %1. Contact MahMUD for help."
		},
		vi: {
			start: "🔫 | Một nhân vật Free Fire đã xuất hiện! Đoán tên đi cưng. 😘",
			correct: "✅ | Đáp án chính xác cưng ơi!\n\nBạn nhận được %1 xu và %2 exp.",
			wrong: "❌ | Sai rồi cưng ơi!\n\n🔥 Đáp án đúng là: %1",
			notYour: "× Đây không phải trò chơi của bạn cưng à! >🐸",
			error: "× Lỗi: %1. Liên hệ MahMUD để được hỗ trợ."
		}
	},

	onReply: async function ({ api, event, Reply, usersData, getLang }) {
		try {
			const { ffNames, author, messageID } = Reply;
			const getCoin = 500;
			const getExp = 121;

			if (event.senderID !== author) {
				return api.sendMessage(getLang("notYour"), event.threadID, event.messageID);
			}

			// ডাবল রিওয়ার্ড আটকাতে সাথে সাথে onReply থেকে সরিয়ে দাও
			global.GoatBot.onReply.delete(messageID);

			const reply = (event.body || "").trim().toLowerCase();
			const isCorrect = ffNames.some(name => reply.includes(name.toLowerCase()));
			const userData = await usersData.get(event.senderID);

			await api.unsendMessage(messageID).catch(() => {});

			if (isCorrect) {
				const currentMoney = Number(userData?.money) || 0;
				const currentExp = Number(userData?.exp) || 0;

				await usersData.set(event.senderID, {
					...userData,
					money: currentMoney + getCoin,
					exp: currentExp + getExp
				});

				return api.sendMessage(getLang("correct", getCoin, getExp), event.threadID, event.messageID);
			} else {
				return api.sendMessage(getLang("wrong", ffNames.join(", ")), event.threadID, event.messageID);
			}
		} catch (error) {
			console.log("Freefire onReply error:", error);
			return api.sendMessage(`× Error: ${error.message}`, event.threadID, event.messageID);
		}
	},

	onStart: async function ({ api, event, getLang }) {
		try {
			const apiUrl = await baseApiUrl();
			const response = await axios.get(`${apiUrl}/api/freefire`);
			const { name, imgurLink } = response.data.freefire || response.data.character || response.data;

			const ffNames = Array.isArray(name) ? name : [name];

			const imageStream = await axios({
				method: "GET",
				url: imgurLink,
				responseType: "stream",
				headers: { 'User-Agent': 'Mozilla/5.0' }
			});

			return api.sendMessage({
					body: getLang("start"),
					attachment: imageStream.data
				},
				event.threadID,
				(err, info) => {
					if (err || !info) return;

					global.GoatBot.onReply.set(info.messageID, {
						commandName: this.config.name,
						type: "reply",
						messageID: info.messageID,
						author: event.senderID,
						ffNames
					});

					setTimeout(() => {
						global.GoatBot.onReply.delete(info.messageID);
						api.unsendMessage(info.messageID).catch(() => {});
					}, 40000);
				},
				event.messageID
			);
		} catch (error) {
			console.error("Freefire Error:", error.message);
			return api.sendMessage(getLang("error", error.message), event.threadID, event.messageID);
		}
	}
};
