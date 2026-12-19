module.exports = {
  config: {
    name: "antileave",
    version: "2.5.1",
    author: "EryXenX",
    category: "events"
  },

  onStart: async ({ event }) => {
    // Detect member leave event
    if (event.logMessageType !== "log:unsubscribe") return;

    // 🚫 AUTO ADD DISABLED
    // Member leave করলে bot আর তাকে automatically add করবে না.

    return;
  }
};
