// code from goatstore
// api: https://store.agi.bd
const axios = require('axios');
const baseApiUrl = async () => {
    return "https://noobs-api.top/dipto";
};

module.exports.config = {
    name: "add",
    aliases: ["teach", "addteach", "shikhao"],
    version: "1.0.0",
    author: "RAYHAN",
    countDown: 2,
    role: 0,
    description: "Baby bot ke Bangla kotha shikhanor jonno alada file",
    category: "chat",
    guide: {
        en: "{pn} [YourMessage] - [Reply1], [Reply2]... \n\nExample:\n{pn} কেমন আছো - ভালো আছী, আপনি কেমন আছেন?\n{pn} ভালোবাসি - আমিও ভালোবাসি বস 🥰\n{pn} তুমি কে - আমি বস RAYHAN এর বেবি বট 😎\n{pn} add কেমন আছো - ভালো আছি"
    }
};

module.exports.onStart = async ({ api, event, args, usersData }) => {
    const link = `${await baseApiUrl()}/baby`;
    const uid = event.senderID;
    
    // পুরা মেসেজ নেওয়া
    let fullText = args.join(" ").trim();
    let dipto = fullText.toLowerCase();

    try {
        if (!args[0]) {
            return api.sendMessage(
`👑 ADD FILE - বস RAYHAN 👑

বাংলা কথা ADD করার নিয়ম:

1️⃣ add [প্রশ্ন] - [উত্তর]
   add কেমন আছো - ভালো আছি বস

2️⃣ teach [প্রশ্ন] - [উত্তর1], [উত্তর2]
   teach ভালোবাসি - আমিও ভালোবাসি, লাভ ইউ

3️⃣ add react [প্রশ্ন] - [ইমোজি]
   add react হাসাও - 😂, 🤣

Example:
add তুমি কে - আমি RAYHAN বসের বট 😎
add কই ছিলা - তোমার অপেক্ষায় ছিলাম 💖
add কি করো - তোমাকে মিস করি 🥰`, event.threadID, event.messageID);
        }

        // যদি add লিখে শুরু করে, সেটা বাদ দাও
        if (dipto.startsWith("add ")) {
            dipto = dipto.replace("add ", "");
            fullText = fullText.replace(/^[Aa]dd\s+/, "");
        }

        // react teach
        if (dipto.startsWith("react ")) {
            let [comd, command] = dipto.split(/\s*-\s*/);
            let final = comd.replace("react ", "").trim();
            if (!command || command.length < 2) {
                return api.sendMessage('❌ | ভুল ফরম্যাট! লিখুন: add react [প্রশ্ন] - [ইমোজি]\nযেমন: add react হাসাও - 😂, 🤣, 😍', event.threadID, event.messageID);
            }
            const res = (await axios.get(`${link}?teach=${final}&react=${command}`)).data.message;
            return api.sendMessage(`✅ React ADD হইছে বস RAYHAN!\n${res}`, event.threadID, event.messageID);
        }

        // normal teach
        if (dipto.includes("-")) {
            let [comd, command] = dipto.split(/\s*-\s*/);
            let final = comd.trim();
            if (!command || command.length < 2) {
                return api.sendMessage('❌ | ভুল ফরম্যাট! লিখুন: add [প্রশ্ন] - [উত্তর]\nযেমন: add কেমন আছো - ভালো আছি বস', event.threadID, event.messageID);
            }
            
            const res = await axios.get(`${link}?teach=${final}&reply=${command}&senderID=${uid}&threadID=${event.threadID}`);
            const teacherName = (await usersData.get(res.data.teacher).catch(() => ({ name: "Unknown" }))).name || "Unknown";
            
            return api.sendMessage(
`✅ ADD হইছে বস RAYHAN!

📝 প্রশ্ন: ${final}
💬 উত্তর: ${command}
👑 Teacher: ${teacherName}
📊 Total Teachs: ${res.data.teachs}

এখন কেউ "${final}" লিখলেই এই উত্তর দিবে!`, event.threadID, event.messageID);
        } else {
            return api.sendMessage('❌ | - চিহ্ন দিতে ভুলে গেছেন বস!\nসঠিক নিয়ম: add [প্রশ্ন] - [উত্তর]\nযেমন: add কেমন আছো - ভালো আছি বস', event.threadID, event.messageID);
        }

    } catch (e) {
        console.log(e);
        return api.sendMessage(`❌ Error: ${e.message}\nAPI off থাকতে পারে বস RAYHAN`, event.threadID, event.messageID);
    }
};