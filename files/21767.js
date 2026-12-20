const fs = require("fs");
module.exports.config = {
  name: "gali",
  version: "1.0.1",
  role: 0,
  author: "𓆩𝑅𝑜𝒷𝒾𝓃𓆪 𝒜𝓁𝒾",
  description: "no prefix",
  category: "no prefix",
  usages: "abal",
  countDown: 5,
};

module.exports.onChat = function ({ api, event, client, __GLOBAL }) {
  var { threadID, messageID } = event;
  if (
    event.body.indexOf("fuck") == 0 ||
    event.body.indexOf("mc") == 0 ||
    event.body.indexOf("chod") == 0 ||
    event.body.indexOf("bal") == 0 ||
    event.body.indexOf("bc") == 0 ||
    event.body.indexOf("maa ki chut") == 0 ||
    event.body.indexOf("xod") == 0 ||
    event.body.indexOf("behen chod") == 0 ||
    event.body.indexOf("🖕") == 0 ||
    event.body.indexOf("madarchod") == 0 ||
    event.body.indexOf("chudi") == 0 ||
    event.body.indexOf("gala gali") == 0
  ) {
    var msg = {
      body: "(Boss Dk , Gali q Dete Ho. Lund Katke Hath M rakh Dunga)",
    };
    api.sendMessage(msg, threadID, messageID);
  }
};
module.exports.onStart = function ({ api, event, client, __GLOBAL }) {};
