// code from goatstore
// api: https://store.agi.bd
module.exports = {
 config: {
 name: "tid",
 version: "1.0",
 author: "—͞𝐏ʀɪᴍᴇ́",
 role: 0,
 category: "utility",
 guide: "{pn}"
 },

 onStart: async function ({ api, event }) {
 api.sendMessage(event.threadID, event.threadID);
 }
};