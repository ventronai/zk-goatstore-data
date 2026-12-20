// code from goatstore
// api: https://store.agi.bd
module.exports = {
    config: {
        name: "addmoney",
        aliases: [],
        version: "1.1.0",
        author: "RS RIFAT",
        countDown: 5,
        role: 2,
        shortDescription: "Add money to another user's balance",
        longDescription: {
            en: "Add money to your own balance, or to another user's balance by replying to their message or mentioning them.",
        },
        category: "economy",
        guide: {
            en: "{pn} <amount> → add to your own balance\n{pn} <amount> (reply to a user's message) → add to that user\n{pn} @mention <amount> → add to the mentioned user\n\nExample:\n{pn} 100\n{pn} @JohnDoe 100",
        },
    },

    onStart: async function ({ event, args, usersData, message }) {
        const { getPrefix } = global.utils;
        const p = getPrefix(event.threadID);

        // Take the last whole-number argument as the amount (works with mentions)
        const numericArgs = args.filter(a => /^\d+$/.test(a));
        const addAmount = parseInt(numericArgs[numericArgs.length - 1]);

        if (isNaN(addAmount) || addAmount <= 0) {
            return message.reply(
                `❌ Invalid amount.\n\nUsage:\n${p}addmoney <amount> (add to yourself)\n${p}addmoney <amount> (reply to a user)\n${p}addmoney @mention <amount>\n\nExample:\n${p}addmoney 100\n${p}addmoney @JohnDoe 100`
            );
        }

        // Find the recipient: reply first, then mention, otherwise the sender (yourself)
        let recipientID;
        if (event.messageReply) {
            recipientID = event.messageReply.senderID;
        } else if (event.mentions && Object.keys(event.mentions).length > 0) {
            recipientID = Object.keys(event.mentions)[0];
        } else {
            recipientID = event.senderID;
        }

        try {
            const recipientData = await usersData.get(recipientID);

            if (!recipientData) {
                return message.reply("❌ Recipient not found. Please make sure the user is valid.");
            }

            const newBalance = (recipientData.money || 0) + addAmount;
            await usersData.set(recipientID, { money: newBalance });

            return message.reply(
                `✅ Successfully added ${addAmount} money to ${recipientData.name}'s balance.\n💰 New balance: ${newBalance}`
            );
        } catch (err) {
            console.error("addmoney error:", err);
            return message.reply("❌ Something went wrong while adding money. Please try again.");
        }
    },
};