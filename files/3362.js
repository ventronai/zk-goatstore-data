// code from goatstore
// api: https://store.agi.bd
"use strict";

const { findUid } = global.utils;
const moment = require("moment-timezone");

module.exports = {
	config: {
		name: "ban",
		version: "1.7",
		author: "Jihad Hasan",
		countDown: 5,
		role: 1,

		description: {
			en: "Ban and remove a member from the group"
		},

		category: "box chat",

		guide: {
			en:
				"{pn} [@tag|uid|fb link|reply] [reason]\n" +
				"{pn} unban [@tag|uid|fb link|reply]\n" +
				"{pn} check"
		}
	},

	langs: {
		en: {
			notFoundTarget:
				"⚠️ Please reply to or mention the member you want to ban.",

			notFoundTargetUnban:
				"⚠️ Please reply to or mention the member you want to unban.",

			userNotBanned:
				"⚠️ This member is not banned.",

			unbannedSuccess:
				"╭━━〔 ✅ 𝐔𝐍𝐁𝐀𝐍𝐍𝐄𝐃 〕━━╮\n" +
				"┃ 👤 %1\n" +
				"┃ Ban removed successfully.\n" +
				"╰━━━━━━━━━━━━━━━━━━╯",

			cantSelfBan:
				"⚠️ You cannot ban yourself.",

			cantBanAdmin:
				"❌ You cannot ban a group administrator.",

			existedBan:
				"❌ This member is already banned.",

			noReason:
				"No reason",

			bannedSuccess:
				"╭━━〔 🔨 𝐁𝐀𝐍𝐍𝐄𝐃 〕━━╮\n" +
				"┃ 👤 Name: %1\n" +
				"┃ 🆔 UID: %2\n" +
				"┃ 📝 Reason: %3\n" +
				"┃\n" +
				"┃ Removing from this group...\n" +
				"┃ ⏳ 3 seconds...\n" +
				"╰━━━━━━━━━━━━━━━━━━╯",

			needAdmin:
				"⚠️ Bot needs administrator permission to remove this member.",

			noName:
				"Facebook User"
		}
	},

	onStart: async function ({
		message,
		event,
		args,
		threadsData,
		getLang,
		usersData,
		api
	}) {
		const threadID = event.threadID;
		const senderID = String(event.senderID);

		const threadData = await threadsData.get(threadID);
		const members = threadData.members || [];
		const adminIDs = threadData.adminIDs || [];

		const dataBanned = await threadsData.get(
			threadID,
			"data.banned_ban",
			[]
		);

		let target;
		let reason = "";

		// UNBAN
		if (args[0]?.toLowerCase() === "unban") {
			const unbanArgs = args.slice(1);

			if (unbanArgs[0] && /^\d+$/.test(unbanArgs[0])) {
				target = unbanArgs[0];
			}
			else if (unbanArgs[0]?.startsWith("https://")) {
				target = await findUid(unbanArgs[0]);
			}
			else if (Object.keys(event.mentions || {}).length) {
				target = Object.keys(event.mentions)[0];
			}
			else if (event.messageReply?.senderID) {
				target = event.messageReply.senderID;
			}
			else {
				return message.reply(getLang("notFoundTargetUnban"));
			}

			if (!target) {
				return message.reply(getLang("notFoundTargetUnban"));
			}

			target = String(target);

			const index = dataBanned.findIndex(
				item => String(item.id) === target
			);

			if (index === -1) {
				return message.reply(getLang("userNotBanned"));
			}

			dataBanned.splice(index, 1);

			await threadsData.set(
				threadID,
				dataBanned,
				"data.banned_ban"
			);

			const name =
				members.find(member =>
					String(member.userID || member.id) === target
				)?.name ||
				await usersData.getName(target) ||
				getLang("noName");

			return message.reply(
				getLang("unbannedSuccess", name)
			);
		}

		// CHECK BANNED MEMBERS
		if (args[0]?.toLowerCase() === "check") {
			if (!dataBanned.length) {
				return message.reply("✅ No banned members found.");
			}

			const participantIDs = (event.participantIDs || []).map(String);
			const botID = String(api.getCurrentUserID());

			const botIsAdmin = adminIDs.some(
				id => String(id) === botID
			);

			if (!botIsAdmin) {
				return message.reply(getLang("needAdmin"));
			}

			for (const user of dataBanned) {
				if (participantIDs.includes(String(user.id))) {
					try {
						await removeMember(api, user.id, threadID);
					}
					catch (error) {
						console.error("[BAN CHECK]", error);
					}
				}
			}

			return;
		}

		// TARGET PRIORITY: REPLY > MENTION > UID > LINK

		if (event.messageReply?.senderID) {
			target = event.messageReply.senderID;
			reason = args.join(" ").trim();
		}
		else if (Object.keys(event.mentions || {}).length) {
			target = Object.keys(event.mentions)[0];

			reason = args
				.join(" ")
				.replace(event.mentions[target], "")
				.trim();
		}
		else if (args[0] && /^\d+$/.test(args[0])) {
			target = args[0];
			reason = args.slice(1).join(" ").trim();
		}
		else if (args[0]?.startsWith("https://")) {
			target = await findUid(args[0]);
			reason = args.slice(1).join(" ").trim();
		}

		if (!target) {
			return message.reply(getLang("notFoundTarget"));
		}

		target = String(target);

		// PREVENT SELF BAN
		if (target === senderID) {
			return message.reply(getLang("cantSelfBan"));
		}

		// PREVENT ADMIN BAN
		if (adminIDs.some(id => String(id) === target)) {
			return message.reply(getLang("cantBanAdmin"));
		}

		// CHECK EXISTING BAN
		if (dataBanned.some(item => String(item.id) === target)) {
			return message.reply(getLang("existedBan"));
		}

		const name =
			members.find(member =>
				String(member.userID || member.id) === target
			)?.name ||
			await usersData.getName(target) ||
			getLang("noName");

		const banReason = reason || getLang("noReason");

		const time = moment()
			.tz(global.GoatBot.config.timeZone || "Asia/Dhaka")
			.format("HH:mm:ss DD/MM/YYYY");

		// SAVE BAN DATA
		dataBanned.push({
			id: target,
			time,
			reason: banReason
		});

		await threadsData.set(
			threadID,
			dataBanned,
			"data.banned_ban"
		);

		// BAN MESSAGE
		await message.reply(
			getLang("bannedSuccess", name, target, banReason)
		);

		// WAIT 3 SECONDS
		await new Promise(resolve => setTimeout(resolve, 3000));

		// REFRESH THREAD DATA
		let freshThreadData;

		try {
			freshThreadData = await threadsData.get(threadID);
		}
		catch (error) {
			console.error("[BAN] Failed to refresh thread data:", error);
			return;
		}

		const freshAdminIDs = freshThreadData.adminIDs || [];
		const botID = String(api.getCurrentUserID());

		// CHECK CURRENT BOT ADMIN STATUS
		const botIsAdmin = freshAdminIDs.some(
			id => String(id) === botID
		);

		if (!botIsAdmin) {
			return message.reply(getLang("needAdmin"));
		}

		// CHECK TARGET STILL IN GROUP
		const freshMembers = freshThreadData.members || [];

		const targetExists = freshMembers.some(
			member =>
				String(member.userID || member.id) === target
		);

		if (!targetExists) {
			return;
		}

		// REMOVE MEMBER
		try {
			await removeMember(api, target, threadID);
		}
		catch (error) {
			console.error("[BAN] Failed to remove member:", error);

			return message.reply(
				"❌ Failed to kick this member. Please check bot permissions and console logs."
			);
		}
	},

	onEvent: async function () {
		return;
	}
};

// REMOVE MEMBER WITH CALLBACK SUPPORT
function removeMember(api, userID, threadID) {
	return new Promise((resolve, reject) => {
		try {
			api.removeUserFromGroup(
				String(userID),
				String(threadID),
				error => {
					if (error) {
						return reject(error);
					}

					resolve();
				}
			);
		}
		catch (error) {
			reject(error);
		}
	});
}
