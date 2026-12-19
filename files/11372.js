// code from goatstore
// api: https://store.agi.bd

const axios = require("axios");

const BOT_WORDS = /\b(bot|robot|goat|chatbot|messenger bot|ai bot)\b/i;
const MAX_GROUPS = 30;
const MAX_CANDIDATES = 6;

module.exports = {
  config: {
    name: "search",
    version: "1.0.0",
    author: "Christus",
    countDown: 60,
    role: 2,
    description: "Search for possible bots and their GitHub projects",
    category: "tools",
    guide: {
      en: "{pn} here\n{pn} all"
    }
  },

  onStart: async function ({ api, event, args, message, threadsData }) {
    const mode = (args[0] || "").toLowerCase();

    if (!["here", "all"].includes(mode)) {
      return message.reply(
        "Usage:\nsearch here - Search this group\nsearch all - Search saved groups"
      );
    }

    const github = axios.create({
      baseURL: "https://api.github.com",
      timeout: 15000,
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "GoatBot-Search",
        ...(process.env.GITHUB_TOKEN
          ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
          : {})
      }
    });

    try {
      await message.reply(
        mode === "here"
          ? "🪼 Searching this group..."
          : "🪻 Searching saved groups..."
      );

      let groups = [];

      if (mode === "here") {
        groups = [event.threadID];
      } else {
        const saved = await threadsData.getAll();

        groups = saved
          .map(item => String(item.threadID))
          .filter(Boolean)
          .slice(0, MAX_GROUPS);
      }

      const candidates = new Map();
      let scanned = 0;

      for (const threadID of groups) {
        try {
          const info = await api.getThreadInfo(threadID);

          if (!info || !Array.isArray(info.participantIDs)) continue;
          if (info.participantIDs.length < 3) continue;

          scanned++;

          const members = Array.isArray(info.userInfo)
            ? info.userInfo
            : Object.values(info.userInfo || {});

          for (const member of members) {
            const name = member.name || "";

            if (
              BOT_WORDS.test(name) &&
              name.length >= 3 &&
              !candidates.has(name.toLowerCase())
            ) {
              candidates.set(name.toLowerCase(), {
                name,
                group: info.threadName || threadID
              });
            }
          }
        } catch (error) {
          continue;
        }
      }

      const selected = [...candidates.values()]
        .slice(0, MAX_CANDIDATES);

      if (!selected.length) {
        return message.reply(
          `Search completed.\n\nGroups scanned: ${scanned}\n` +
          "No accounts with recognizable bot names were found.\n" +
          "This does not mean there are no bots in these groups."
        );
      }

      const results = [];

      for (const bot of selected) {
        try {
          const response = await github.get(
            "/search/repositories",
            {
              params: {
                q: `${bot.name} in:name,description`,
                sort: "stars",
                order: "desc",
                per_page: 3
              }
            }
          );

          for (const repo of response.data.items || []) {
            let forks = [];

            try {
              const forkResponse = await github.get(
                `/repos/${repo.full_name}/forks`,
                { params: { per_page: 3, sort: "stargazers" } }
              );

              forks = forkResponse.data;
            } catch (error) {}

            results.push({
              bot: bot.name,
              group: bot.group,
              repo,
              forks
            });
          }
        } catch (error) {
          if (error.response?.status === 403) {
            return message.reply(
              "GitHub API rate limit reached. Try again later or configure GITHUB_TOKEN."
            );
          }
        }
      }

      if (!results.length) {
        return message.reply(
          `Scanned ${scanned} groups.\nNo matching public GitHub repositories found.`
        );
      }

      let output = "╭─── SEARCH RESULTS ───╮\n";
      output += `Groups scanned: ${scanned}\n`;
      output += `Possible bots: ${selected.length}\n`;
      output += `Repositories: ${results.length}\n\n`;

      for (const item of results) {
        output += `🤖 Possible bot: ${item.bot}\n`;
        output += `📁 Group: ${item.group}\n`;
        output += `📦 Repository: ${item.repo.full_name}\n`;
        output += `⭐ Stars: ${item.repo.stargazers_count}\n`;
        output += `🍴 Forks: ${item.repo.forks_count}\n`;
        output += `🔗 ${item.repo.html_url}\n`;

        if (item.forks.length) {
          output += "Fork projects:\n";

          for (const fork of item.forks) {
            output += `• ${fork.full_name}\n`;
            output += `${fork.html_url}\n`;
          }
        }

        output += "\n";
      }

      output += "╰─── END SEARCH ───╯";
      output += "\n\nNote: Matches are suggestions, not verified identities or source-code origins.";

      return message.reply(output.slice(0, 19000));

    } catch (error) {
      console.error("SEARCH ERROR:", error);
      return message.reply(
        "❌ Search failed. Check Facebook API access and GitHub API availability."
      );
    }
  }
};
