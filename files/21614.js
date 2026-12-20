module.exports = {
  config: {
		shortDescription: "Delete (System)", // auto-added: was missing, caused blank entry in help
		guide: "{pn}", // auto-added: was missing, caused blank usage in help
    name: "delete",
    aliases: ["del"],
    author: "HR ID OY",
role: 2,
    category: "System"
  },

  onStart: async function ({ api, event, args }) {
    const fs = require('fs');
    const path = require('path');

    const fileName = args[0];

    if (!fileName) {
      api.sendMessage("Please provide a file name to delete.", event.threadID);
      return;
    }

    const filePath = path.join(__dirname, fileName);

    fs.unlink(filePath, (err) => {
      if (err) {
        console.error(err);
        api.sendMessage(`❎ | Failed to delete ${fileName}.`, event.threadID);
        return;
      }
      api.sendMessage(`✅ ( ${fileName} ) Deleted successfully!`, event.threadID);
    });
  }
};
