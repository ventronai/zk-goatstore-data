// code from goatstore
// api: https://store.agi.bd
module.exports = {
  config: {
    name: "bts",
    version: "1.0.2",
    author: "𝐂𝐘𝐁𝐄𝐑 ☢️_𖣘 -𝐁𝐎𝐓 ⚠️ 𝑻𝑬𝑨𝑴_ ☢️",
    countDown: 5,
    role: 2, // শুধু Bot Admin ব্যবহার করতে পারবে
    description: {
      en: "BTS fan কে ট্যাগ করে গালিগালাজ করার কমান্ড",
      vi: "BTS fan কে ট্যাগ করে গালিগালাজ করার কমান্ড"
    },
    category: "admin",
    guide: {
      en: "{pn} @tag",
      vi: "{pn} @tag"
    }
  },

  onStart: async function ({ api, event, args, message }) {
    const mention = Object.keys(event.mentions)[0];
    
    if (!mention) {
      return message.reply("যেই BTS ফ্যান কে শিক্ষা দিতে চান তাকে @ম্যানশন দিন👿");
    }

    const name = event.mentions[mention];
    const mentions = [{
      id: mention,
      tag: name
    }];

    const send = (msg) => {
      if (typeof msg === "string") {
        api.sendMessage(msg, event.threadID);
      } else {
        api.sendMessage(msg, event.threadID);
      }
    };

    send("বজ্জাত BTS ফ্যান");

    setTimeout(() => {
      send({
        body: "তর মতো ফাজিল পলা পাইন এই প্রথম দেখলাম-!!😈। " + name,
        mentions
      });
    }, 3000);

    setTimeout(() => {
      send({
        body: "টোকাই পলা পাইন-!!😹.. " + name,
        mentions
      });
    }, 5000);

    setTimeout(() => {
      send({
        body: "BTS ফ্যানদের জায়গায় নাই তদের মতো BTS ফ্যান কে পেলে হাতে পায়ের রগ কেতে দিতাম-!!🩸🪓 " + name,
        mentions
      });
    }, 7000);

    setTimeout(() => {
      send({
        body: "দুরব চাওয়া মর তোর মতো ফাজিল আমাদের গ্রুপ এ থাকার যোগ্য-!!😹😈 " + name,
        mentions
      });
    }, 9000);

    setTimeout(() => {
      send({
        body: "কামলা পলা পাইন কামলা দিবি দে এতো নাটক  কসর কেনো-!!😹 " + name,
        mentions
      });
    }, 12000);

    setTimeout(() => {
      send({
        body: "তুই তরা মা বাবার জারজ সন্তান-!!😈 " + name,
        mentions
      });
    }, 15000);

    setTimeout(() => {
      send({
        body: "বাপ চিনে লাগতে আসিস না হলে পরে আপসস করতে হবে-!!😈😹 " + name,
        mentions
      });
    }, 17000);

    setTimeout(() => {
      send({
        body: "ফাইলাম করি ভালো কথা তুই তর বাপের সাথে লাগতে আসবি কেনো রে BTS ফ্যান-!!🤬😈 " + name,
        mentions
      });
    }, 20000);

    setTimeout(() => {
      send({
        body: "তুই এতো টা খারাপ যে তোকে দেখে জাহান্নাম ও ভয়ে কান্না করছে-!!🙂 " + name,
        mentions
      });
    }, 23000);

    setTimeout(() => {
      send({
        body: "সময় থাকতে মানুষ হয়ে যা না হলে তরে আমাদের মানুষ করতে হবে-!!😈। " + name,
        mentions
      });
    }, 25000);

    setTimeout(() => {
      send({
        body: "ভিক্ষা করে তর জীবন চলে আর তুই আসছোট বাবাদের সাথে লাগতে-!!😈। " + name,
        mentions
      });
    }, 28500);

    setTimeout(() => {
      send({
        body: "দিন রাত হাত মাইরা বলস তুই পাপি নাহ তুই ভালো মানুষ-!!😹 " + name,
        mentions
      });
    }, 31000);

    setTimeout(() => {
      send({
        body: "টোকাই পলা পাইন আমাদের ডাস্টবিনের ময়লা আবর্জনা টুকিয়ে তর জীবন চলে আর তুই আমাদের উপরে আসস কথা বলতে-!!😹  " + name,
        mentions
      });
    }, 36000);

    setTimeout(() => {
      send("থাপ্পর খাবি তো বাপ চিনবি-!!😹");
    }, 39000);

    setTimeout(() => {
      send({
        body: "ভিক্ষা মাইংগা খাস আবার বড়ো বড়ো কথা বলস সরম করে নাহ BTS ফ্যান-!!😹। " + name,
        mentions
      });
    }, 42000);

    setTimeout(() => {
      send({
        body: "আমার ইসলাম এর সাথে লাগতে আসিস নাহ তোর জীবন এক থাপ্পড়ে শেষ করে দিবো " + name,
        mentions
      });
    }, 48000);

    setTimeout(() => {
      send({
        body: "তর মতো BTS ফ্যান আমাদের পা চেটে খায় আর তুই আমাদের সাথে লাগতে আসোস-!!😹😈 " + name,
        mentions
      });
    }, 51000);

    setTimeout(() => {
      send({
        body: "আমাদের নামে উল্টো পালটা কথা বইলা তর জীবন নিয়ে টানা টানি করিস নাহ-!!😹 " + name,
        mentions
      });
    }, 54000);

    setTimeout(() => {
      send({
        body: "আমাদের পা চেটে খাওয়া পোলা পাইন আমাদের সাথে লাগতে আসবি-!!😈🤬 " + name,
        mentions
      });
    }, 57000);

    setTimeout(() => {
      send({
        body: "বাইমানি করি তাও আবার আমাদের সাথে তর নাম পরিবর্তন করে দিমু আসিস আমাদের এই খানে-!!😹 " + name,
        mentions
      });
    }, 59400);

    setTimeout(() => {
      send({
        body: "দিন রাত নেসা পানি খারাপ কাজ করে তুই বলিস মুমিন বান্দা-!!😹 " + name,
        mentions
      });
    }, 63000);

    setTimeout(() => {
      send({
        body: "তর মতো নাফরমানি বান্ধা আমাদের বাল এর জজ্ঞ নাহ-!!😹 " + name,
        mentions
      });
    }, 66000);

    setTimeout(() => {
      send({
        body: "তুই খারাপ কাজ করে আমাদের সাথে লাগতে আসবি তর হার গুরো করে দিবো-!!🦴😹 " + name,
        mentions
      });
    }, 69000);

    setTimeout(() => {
      send({
        body: "গালা গালি করবি তো মুখ শিলাই করে দিমহ-!!😁😷। " + name,
        mentions
      });
    }, 72000);

    setTimeout(() => {
      send({
        body: "তোর মুখে ভাতরুমের গন্ধ যা আগে দাত মেঝে আয় পরে কথা বলিস-!!😁 " + name,
        mentions
      });
    }, 75000);

    setTimeout(() => {
      send({
        body: "তুই লাগবি আমাদের সাথে আসিস তোর জা আছে এখন পরে তা নিয়েও ফিরতে পারবি নাহ-!!😁 " + name,
        mentions
      });
    }, 81000);

    setTimeout(() => {
      send({
        body: " বাস্ট্রাড এর বাচ্ছা বস্তির পোলা-!!🤧🤮  " + name,
        mentions
      });
    }, 87000);

    setTimeout(() => {
      send("তর মা বাবার জারজ শন্তান-!!🤬😈");
    }, 93000);

    setTimeout(() => {
      send({
        body: "তর মতো BTS ফ্যান পশুর থেকে নিক্রিসঠো-!!😈 " + name,
        mentions
      });
    }, 99000);

    setTimeout(() => {
      send({
        body: "তর জন্মদাতা রাস্তার কুত্তা-!!🤧😹 " + name,
        mentions
      });
    }, 105000);

    setTimeout(() => {
      send({
        body: "তুই কিত্তা তাই কুত্তার মতো শুধু গেও গেও করস-!!😹 " + name,
        mentions
      });
    }, 111000);

    setTimeout(() => {
      send({
        body: "তোর হয়তো জানা নেই ইসলাম কি জিনিস  ইসলাম এর পাওয়ার কতো টুকু-!!😎⚡⛈️ " + name,
        mentions
      });
    }, 114000);

    setTimeout(() => {
      send({
        body: "সেই দিন কার কামলা পলা পাইন-!!😁  " + name,
        mentions
      });
    }, 120000);

    setTimeout(() => {
      send({
        body: "জুয়ারি গাঞ্জুটি পোলা পাইন ইসলামিক গ্রুপ এ থাকার জজ্ঞ নাহ-!!🤬  " + name,
        mentions
      });
    }, 126000);

    setTimeout(() => {
      send({
        body: "বস্তির ছেলে অনলাইনের কিং-!!😹 " + name,
        mentions
      });
    }, 132000);

    setTimeout(() => {
      send({
        body: "তুই টোকাই কিং-!!😹 " + name,
        mentions
      });
    }, 138000);

    setTimeout(() => {
      send({
        body: "টাকার অভাবে মরা গরু খাস-!!😹 " + name,
        mentions
      });
    }, 144000);

    setTimeout(() => {
      send({
        body: "টোকাই সেলিব্রেটি-!!😹 " + name,
        mentions
      });
    }, 150000);

    setTimeout(() => {
      send({
        body: "ভাত খাইবার ভাত পাস না আর কথা বলতে আসোস আমাদের সাথে-!!😹 " + name,
        mentions
      });
    }, 156000);

    setTimeout(() => {
      send({
        body: "ফকিন্নি পোলাপান-!!😹 " + name,
        mentions
      });
    }, 162000);

    setTimeout(() => {
      send({
        body: " বস্তিরন্দালাল এর বাচ্ছা বস্তির পোলা-!!😹  " + name,
        mentions
      });
    }, 168000);

    setTimeout(() => {
      send("জারজ শন্তান জা ভাগ-!!😹😈");
    }, 171000);

    setTimeout(() => {
      send({
        body: "hare is বস্তি পোলা-!!😹 " + name,
        mentions
      });
    }, 174000);

    setTimeout(() => {
      send({
        body: "বান্তেয়ামি করার জায়গা পাস না-!!🤬 " + name,
        mentions
      });
    }, 177000);

    setTimeout(() => {
      send({
        body: "লাগতে আসিস নাহ ভারচুয়াল জীবন হারাম করে দিমু-!!🤬😈 " + name,
        mentions
      });
    }, 180000);

    // নিচের অংশগুলোতে টাইমিং ওভারল্যাপ আছে (অরিজিনাল কোড অনুসারে রাখা হয়েছে)
    setTimeout(() => {
      send({
        body: "আব্বা ডাক তাহলে মানুষ হবার ট্রিক বলে দিমু-!!😹 " + name,
        mentions
      });
    }, 9000);

    setTimeout(() => {
      send({
        body: "আর বাপের সাথে লাগতে আসবি-!!😾😈 " + name,
        mentions
      });
    }, 12000);

    setTimeout(() => {
      send({
        body: "ঠাপ খাবি বাপ চিনবি-!!😹😈 " + name,
        mentions
      });
    }, 15000);

    setTimeout(() => {
      send({
        body: "তেরামি করবি গার মটকে দিবো-!!🤬😈 " + name,
        mentions
      });
    }, 17000);

    setTimeout(() => {
      send({
        body: "বারা বারি করবি তর বন রে নিয়ে পালাবো-!!🤧😈 " + name,
        mentions
      });
    }, 20000);

    setTimeout(() => {
      send({
        body: "বারা বারি করবি তোর মুখে হাইগ্যা দিমু-!!🤮😹 " + name,
        mentions
      });
    }, 23000);

    setTimeout(() => {
      send({
        body: "পাকনাকি করবি গু এর সাগরে ডুবাইয়া মারমু-!!😹🤮 " + name,
        mentions
      });
    }, 25000);

    setTimeout(() => {
      send({
        body: "তর রাতে আকাম করার ভিডিও ভাইরাল করে দিমু বারা বারি করবি তো-!!😹🤧 " + name,
        mentions
      });
    }, 28500);

    setTimeout(() => {
      send({
        body: "বেয়াদব দের সাথে কথা বলতে চাই না দূরে যাইয়া মর-!!🤧🤮 " + name,
        mentions
      });
    }, 31000);

    setTimeout(() => {
      send({
        body: "বেশি কাহিনি করবি তর বন রে নিয়ে কাহিনি বানিয়ে দিমু-!!😹  " + name,
        mentions
      });
    }, 36000);

    setTimeout(() => {
      send("তুই কই তর বন এর টুনটুনি সই-!!😹🥵");
    }, 39000);

    setTimeout(() => {
      send({
        body: "পালাইস নাহ পালাইস নাহ এমন ঠাপ দিমু পালানো জায়গায় পাবি না-!!😹 " + name,
        mentions
      });
    }, 3000);

    setTimeout(() => {
      send({
        body: "তোর চিকোন সুন্দরী বন কে উম্মাহ-!!😹💋 " + name,
        mentions
      });
    }, 5000);

    setTimeout(() => {
      send({
        body: "বারি বারি করবি তোর বউ রে নিয়ে খেলমু পাট খেতে নিয়ে-!!😹 " + name,
        mentions
      });
    }, 7000);

    setTimeout(() => {
      send({
        body: "গালা গালি ৪২০ পাতার নাম পুদিনা তো মতো কা।লা পোলা পাইন চু**না-!!😈😹 " + name,
        mentions
      });
    }, 9000);

    setTimeout(() => {
      send({
        body: "হট করে দিমু তর বন রে তেরামি করবি তো-!!😹🥵।  " + name,
        mentions
      });
    }, 12000);

    setTimeout(() => {
      send({
        body: "৯৯৯ এই নুম্বার এ কল দে তর বন রে কিডনাপ করমু-!!😹 " + name,
        mentions
      });
    }, 15000);

    setTimeout(() => {
      send({
        body: "তেরিং বেরিং করবি তো তর গুসঠি গারমু-!!😹🤬 " + name,
        mentions
      });
    }, 17000);

    setTimeout(() => {
      send({
        body: "গু খাওরা BTS ফ্যান-!!🤮😹 " + name,
        mentions
      });
    }, 20000);

    setTimeout(() => {
      send({
        body: "তেল মজামু আসিস-!!😹🤬 " + name,
        mentions
      });
    }, 23000);

    setTimeout(() => {
      send({
        body: "ওজান কুজাত এর জায়গা নাই আমার সহরে-!!🤬😈 " + name,
        mentions
      });
    }, 25000);

    setTimeout(() => {
      send({
        body: "তর মতাও BTS ফ্যান আমাদের সাথে লাগতে আসছে বাহ-!!😹 " + name,
        mentions
      });
    }, 28500);

    setTimeout(() => {
      send({
        body: "BTS ফ্যান এর বাচ্চা হিজলার সাথে তার কাতা-!!🤬🥵 " + name,
        mentions
      });
    }, 31000);

    setTimeout(() => {
      send({
        body: "BTS ফ্যান এর বাচ্চা এমন ঠাপ দিমু তোর বন রে শুধা লারাইয়া ফেলমু-!!😈🤬 " + name,
        mentions
      });
    }, 36000);

    setTimeout(() => {
      send("তেরিং বেতিং করবি তোর বন এর জৌবোন নষ্ট করে দিমু-!!🥵😹");
    }, 39000);

    setTimeout(() => {
      send("তর মার সাথে রাতে আকাম করগা ভালো না লাগলে-!!🥵🤬");
    }, 40000);

    setTimeout(() => {
      send("কিং অফ ফকিন্নির পলা-!!✌️😈 ");
    }, 41000);

    setTimeout(() => {
      send("কিং অফ ঘু খোর টোকাই পোলা-!!✌️😈 ");
    }, 42000);

    setTimeout(() => {
      send("next time লাগতে আসার আগে ১০ বার ভাবিস-!!🤬😈 ");
    }, 41000);
  }
};
