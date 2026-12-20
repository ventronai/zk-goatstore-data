const fs = require("fs-extra");

module.exports = {
	config: {
		name: "restart",
		version: "1.1",
		author: "𓆩𝑅𝑜𝒷𝒾𝓃𓆪 𝒜𝓁𝒾",
		countDown: 5,
		role: 2,
		description: {
			vi: "Khởi động lại bot",
			en: "Restart bot"
		},
		category: "Owner",
		guide: {
			vi: "   {pn}: Khởi động lại bot",
			en: "   {pn}: Restart bot"
		}
	},

	langs: {
		vi: {
			restartting: "🔄 | Đang khởi động lại bot..."
		},
		en: {
			restartting: "🔄 | Restarting bot..."
		},
		tl: {
			restartting: "🔄 | Nire-restart ang bot..."
		},
		hi: {
			restartting: "🔄 | Bot restart ho raha hai..."
		},
		ar: {
			restartting: "🔄 | جارٍ إعادة تشغيل البوت..."
		},
		bn: {
			restartting: "🔄 | Bot পুনরায় চালু হচ্ছে..."
		}
	},

	onLoad: function ({ api }) {
		const pathFile = `${__dirname}/tmp/restart.txt`;
		if (fs.existsSync(pathFile)) {
			const [tid, time] = fs.readFileSync(pathFile, "utf-8").split(" ");
			api.sendMessage(`✅ | Bot restarted\n⏰ | Time: ${(Date.now() - time) / 1000}s`, tid);
			fs.unlinkSync(pathFile);
		}
	},

	onStart: async function ({ api, message, event, getLang }) {
		const pathFile = `${__dirname}/tmp/restart.txt`;
		fs.writeFileSync(pathFile, `${event.threadID} ${Date.now()}`);

		const steps = [
			"[██░░░░░░░░] 20%",
			"[████░░░░░░] 40%",
			"[███████░░░] 70%",
			"[██████████] 100%"
		];

		let progressMessage;
		try {
			progressMessage = await new Promise((resolve, reject) => {
				api.sendMessage(steps[0], event.threadID, (err, info) => {
					if (err) return reject(err);
					resolve(info);
				}, event.messageID);
			});

			for (const step of steps.slice(1)) {
				await new Promise(resolve => setTimeout(resolve, 800));
				if (typeof api.editMessage === "function" && progressMessage?.messageID)
					await api.editMessage(step, progressMessage.messageID);
			}

			await new Promise(resolve => setTimeout(resolve, 800));
			if (typeof api.editMessage === "function" && progressMessage?.messageID)
				await api.editMessage(`🔄 | ${getLang("restartting")}\n${steps[3]}`, progressMessage.messageID);
		} catch (err) {
			logRestartError(err);
			await message.reply(getLang("restartting"));
		}

		// index.js restarts Robin.js when it exits with code 2.
		process.exit(2);
	}
};

function logRestartError(error) {
	console.error("Restart progress error:", error?.message || error);
}