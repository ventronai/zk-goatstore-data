// code from goatstore
// api: https://store.agi.bd
const fs = require("fs-extra");
const axios = require("axios");

let lastPlayed = -1;

module.exports = {
  config: {
    name: "hot6",
    version: "1.0.3",
    author: "SHAHADAT SAHU",
    countDown: 5,
    role: 0,
    shortDescription: "Random hot video",
    longDescription: "Sends a random hot video from the list",
    category: "media",
    guide: {
      en: "{pn}"
    }
  },

  onStart: async function ({ api, event }) {
    const { threadID, messageID } = event;

    const videoLinks = [
      "https://drive.google.com/uc?export=download&id=1DPE3Oo2QSzEVKbgE5CbnJGAX16IMcG2C",
      "https://drive.google.com/uc?export=download&id=1DJPcWco6WFnfLTwa28XZMdhcDEKzYukQ",
      "https://drive.google.com/uc?export=download&id=1DZ_1wRItCK8B9wT6TQ1NlH3-V4ul1x8q",
      "https://drive.google.com/uc?export=download&id=1DJZ0jnaRPS2Pq3D_b-xFjMWlfdxQW80a",
      "https://drive.google.com/uc?export=download&id=1EDdiUaFAFAX9Sy6qoizrcd6h3S6M-H1W",
      "https://drive.google.com/uc?export=download&id=1D9l-zGTB2ZCnhGYnOR1Y1GygnFO12KOx",
      "https://drive.google.com/uc?export=download&id=1Dkki3NB-bErOo41u6mMAesUNyzaK-xcV",
      "https://drive.google.com/uc?export=download&id=1DnMnX5Y4-PLDT5c9v8qko6TANFLmiBfj",
      "https://drive.google.com/uc?export=download&id=1DT_e5vknWWH2c0QB8rdHtLRHaI1voJKk",
      "https://drive.google.com/uc?export=download&id=1DTXWUsYbEqFB0pwdBndsJVbTDNRpYLRh",
      "https://drive.google.com/uc?export=download&id=1CdSQFpqdHGb-mLY7B11QE_mzSEsLk6ct",
      "https://drive.google.com/uc?export=download&id=1CiuNzx5ySZJcByVkhmYePfD4SGiPXANo",
      "https://drive.google.com/uc?export=download&id=1CnAIypeceTDi7bdubCMG76FI2DiMTZgC",
      "https://drive.google.com/uc?export=download&id=1DNoZ7XIKUnwJkXU7Ce4Dp2R3wdNgNiui",
      "https://drive.google.com/uc?export=download&id=1CalzQLKWvhKvQXp4T0T2GL3CEG97U4AS",
      "https://drive.google.com/uc?export=download&id=1CaVat1YKppKsEVF6E3bVEYZh08IJRt5U",
      "https://drive.google.com/uc?export=download&id=1DLB0qSrZlvmfYnM1COaMU83qDfwCCtmF",
      "https://drive.google.com/uc?export=download&id=1CiIemCjTcxcHG9R6bJrIKCZgNq34MaGj",
      "https://drive.google.com/uc?export=download&id=1Dhv1cEKsRxAGk1lYhxpZp-yR9DUx8zVY",
      "https://drive.google.com/uc?export=download&id=1Cj4cA5lxffQtpF9TBGhwaNosGwyUrNEW",
      "https://drive.google.com/uc?export=download&id=1ELthYZYuPm76rO3qGfordD-5C9V7FdQF",
      "https://drive.google.com/uc?export=download&id=1ECpc89QFu-meH2AvfCLsQpi6awmQjUfx",
      "https://drive.google.com/uc?export=download&id=1ABtEvo3Cvls7pkA4e937k9aNAL_YJc8Q",
      "https://drive.google.com/uc?export=download&id=1AB6SN7vCf7CD1sKiklfPHZOCzf3x8iLG",
      "https://drive.google.com/uc?export=download&id=1AC3BNRdKYOMAAS1lhu91PMkY27C0woVH",
      "https://drive.google.com/uc?export=download&id=1ACc1GddqGYPo80E4vStBvqVXA7FcdMlS",
      "https://drive.google.com/uc?export=download&id=1BKjLsM7owAO97f8R3hlSjTUgKZ2lVn6c",
      "https://drive.google.com/uc?export=download&id=1AQRYq6PPWpiUY7lpLvMy3gXvGOWmSlSs",
      "https://drive.google.com/uc?export=download&id=19PIfqFwxPx93nFAMuo1w8RxvdpVOfq7j",
      "https://drive.google.com/uc?export=download&id=1a7XsNXizFTTlSD_gRQwK4bDA3HPam56W",
      "https://drive.google.com/uc?export=download&id=1aF6H24ILE6wIFGW3M3BGXg8l63ktP8B3",
      "https://drive.google.com/uc?export=download&id=1_ysGMbGZQexheta6tuSBhJQDeAMioXr_",
      "https://drive.google.com/uc?export=download&id=1bTwYfovA2YKCs_kskWyp2GHh7K9XHQN0",
      "https://drive.google.com/uc?export=download&id=1bPdkmq6lKm8BGwxkWaADHe0kutTtEujR",
      "https://drive.google.com/uc?export=download&id=1b_evUu8zmfiPs-CeaZp1DkkArB5zl5x-",
      "https://drive.google.com/uc?export=download&id=1brkBa03NdRCx6lfrjopbWJUCoJupCRYg",
      "https://drive.google.com/uc?export=download&id=1c6SCqToTZamfuiiz5LrckOxDYT9gnJGu",
      "https://drive.google.com/uc?export=download&id=1bv8GL0XDReocf1NfZBMCNoMAsBBwDE1i",
      "https://drive.google.com/uc?export=download&id=1c01XFZFNYRi_harhEbPvf-i25QIo9c0V",
      "https://drive.google.com/uc?export=download&id=1bs5sI8NDRVK_omefR59how1UjZ6TEu91",
      "https://drive.google.com/uc?export=download&id=1bcIoyM9T_wQlaXxar4nVjCXsKHavRmnb",
      "https://drive.google.com/uc?export=download&id=1boVaYpbxIH3RItPY6k0Ld2F98YasHVq9",
      "https://drive.google.com/uc?export=download&id=1c5YXcgK3kOx6bTfVjxNGGMdDYbGmVInC",
      "https://drive.google.com/uc?export=download&id=1c1OHfuq-YBOO-UwO5uybPqO7gOqTwInp",
      "https://drive.google.com/uc?export=download&id=1jsoQ4wuRdN6EP6jOE3C0L6trLZmoPI0L",
      "https://drive.google.com/uc?export=download&id=1jr4YzPNCTOj_lfdOSnauXfTPJkbuqS3f",
      "https://drive.google.com/uc?export=download&id=1tlon-avneE7lQF2rS13GOeiuLWIUEA7J",
      "https://drive.google.com/uc?export=download&id=1tqaCw0vfG2zJDijgsFF2UTlOB-EmI4SZ",
      "https://drive.google.com/uc?export=download&id=1ta1ujBjmcvxSuYVwQ3oEXIJsnPCW2VZO",
      "https://drive.google.com/uc?export=download&id=1svD1h3vEYbwxMeU5v4c2wQPBaU90fcEx",
      "https://drive.google.com/uc?export=download&id=1seUwXvoVFyCzOA5SykF9uxhlwuwLzPn0",
      "https://drive.google.com/uc?export=download&id=1t2oFQmOtw-6V_ahWzYo08v1g2oGnkhPL",
      "https://drive.google.com/uc?export=download&id=196GS-0a1HOGF5qOel3P7AC0rPEGgognO",
      "https://drive.google.com/uc?export=download&id=19-UI5cf2l3E4KXZ69Ts2wue92tdZLb0d",
      "https://drive.google.com/uc?export=download&id=1AKLgQKT7Dr-LFWynOlA4lDN-ySPkDOD8",
      "https://drive.google.com/uc?export=download&id=192rfTydqFBuqffcLqdAalM-lX06RWArY",
      "https://drive.google.com/uc?export=download&id=1AEqPO50O1eanOMIOwzIZrnsdYk3M3-Q7",
      "https://drive.google.com/uc?export=download&id=1BRyantlhCTiu74LQG2f_PrJnRpkbUaUI",
      "https://drive.google.com/uc?export=download&id=19geIE0T2JrI3FV1jUrT6KxFSyrxrAXaQ",
      "https://drive.google.com/uc?export=download&id=19qUOL6usIDDO9HyzgwA4GS84b1fn43KX",
      "https://drive.google.com/uc?export=download&id=19O390CZ84TAibBs-ia-V15KrJS2ia2u4",
      "https://drive.google.com/uc?export=download&id=1BA6o7VFYy5sf92o1_gQJQn7y8LTNhuWr",
      "https://drive.google.com/uc?export=download&id=1BulVr8xplV69FbkF2RkibuM5qGXqsAtO",
      "https://drive.google.com/uc?export=download&id=18qb8fMubr2U5PPI7KJ3q45T-oNXI5oOB",
      "https://drive.google.com/uc?export=download&id=1A0RSYaykjcpUBnc8vGQHdShULj-M8vxF",
      "https://drive.google.com/uc?export=download&id=18a_Y0AFxdFadgjaTqCNcgkUidvwyIoSh",
      "https://drive.google.com/uc?export=download&id=1BSHYwtZNTIlTFqIIhddwYkxy5yWfJhH7",
      "https://drive.google.com/uc?export=download&id=19OWbsQ01CK7-waMYHBwIL2iPeCuV9Fi4",
      "https://drive.google.com/uc?export=download&id=19NJRYXib7JGJhWuKFDCONbfVvnMLw7h8",
      "https://drive.google.com/uc?export=download&id=19F6ZTSXDE6UTHXmdOzu7KoWDn7CjHP3v",
      "https://drive.google.com/uc?export=download&id=19zTnXe0H2TRp2vtjAjNQeO8FNg_WA4DE",
      "https://drive.google.com/uc?export=download&id=19ibqiqQziTwG39_rnadLw_RlR8iTsKja",
      "https://drive.google.com/uc?export=download&id=18dN7BgO2LvxtA4uYjNS1ujN4xNHCSckD",
      "https://drive.google.com/uc?export=download&id=19krxxa6N7YYBpZf9cGZtLjvTKDzpLFIl",
      "https://drive.google.com/uc?export=download&id=1B5OcYmB6l1POe7iAG2jKbk9cJYRK3uaR",
      "https://drive.google.com/uc?export=download&id=1BaeV1dSUEb6PWWrUur5CUjiyH-0tWMgQ",
      "https://drive.google.com/uc?export=download&id=19Ut381EDTdjYPRnPvy3pQq6oyQ5Y8bq3",
      "https://drive.google.com/uc?export=download&id=1BwWdiggrcPRemz3UHtQZ8PxBSexLY_cp",
      "https://drive.google.com/uc?export=download&id=1ARSdgb82oP6DsIUi-YxDaZu-XSMOJdz1",
      "https://drive.google.com/uc?export=download&id=19A4UI8fCQnFd1Z3aONYNrf2jYsCcoFn4",
      "https://drive.google.com/uc?export=download&id=1C2ZX7bRSM04DZ9tKTT3l4oj4Qi2Fbkdt",
      "https://drive.google.com/uc?export=download&id=1A1zlmgOTsPoJHmyXDm4T49cmjSbTLgg0",
      "https://drive.google.com/uc?export=download&id=18tOHBnG_vrnG_io6Kgj1LPI36-7mDsBy",
      "https://drive.google.com/uc?export=download&id=19fhL4nvaVT2ehz93W0DPRVocrczSljaF",
      "https://drive.google.com/uc?export=download&id=1AixGc0pxlmpmgHYu5wAbDlYHv2whRqDg",
      "https://drive.google.com/uc?export=download&id=1BMuw5bV5I100iACo52fGujoL5vQDlRVA",
      "https://drive.google.com/uc?export=download&id=1BenMV3N13x80P-hEG4G8u5opRxm6Vlfc",
      "https://drive.google.com/uc?export=download&id=1AUlNoTFOWKSFhRPpjv1KCv48MGpd8r0C",
      "https://drive.google.com/uc?export=download&id=1AIeMHRnwQ0SUN0TiPQ32UHyx9eL9cicL",
      "https://drive.google.com/uc?export=download&id=1BAMLpNMZQaHhWNKIsjCDFAdTnQvhuQh7",
      "https://drive.google.com/uc?export=download&id=1BoUF2w17L9XGnqlqG3JibQr7iP7Anmqs",
      "https://drive.google.com/uc?export=download&id=1Bk_ITSsW_RAVKniu69RYVMpqZAT7kABl",
      "https://drive.google.com/uc?export=download&id=19erDLH1W5-rOvUHOBNpg0Ur0lS3O88a8",
      "https://drive.google.com/uc?export=download&id=1A-yFTjlvltRjyDZEnyQrpmZsYgLQRTbi",
      "https://drive.google.com/uc?export=download&id=192VVIzLzmh4hTekLiL_7PeleZUCs5uj3",
      "https://drive.google.com/uc?export=download&id=19TcB5dAvlS3-47WWFKvXgZrNlG7l0r0o",
      "https://drive.google.com/uc?export=download&id=19gPSfV0_Dx1tE8bOYciUICS7Wk9h4x-l",
      "https://drive.google.com/uc?export=download&id=1AHFuEHZ2NhYPaiZDAQZVvZHHuu1DQR13",
      "https://drive.google.com/uc?export=download&id=1AcGr8oNrQUxpO8FTBvypImLJu6u0Nehh",
      "https://drive.google.com/uc?export=download&id=19cTN8R1si-0a-2HHRl51531B9LeUVGgi",
      "https://drive.google.com/uc?export=download&id=1BC7jTudYN-6_BKks4GZwjK3CDFKNtftG",
      "https://drive.google.com/uc?export=download&id=1BR50XoBRpCv1oN9WrfPTYx8fNWjSy0Ql"
    ];

    let index;
    do {
      index = Math.floor(Math.random() * videoLinks.length);
    } while (index === lastPlayed && videoLinks.length > 1);
    lastPlayed = index;

    const fileId = videoLinks[index].match(/id=([^&]+)/)[1];
    const path = __dirname + "/cache/hot_" + Date.now() + ".mp4";

    try {
      api.setMessageReaction("🔥", messageID, () => {}, true);

      const downloadUrl = await getGoogleDriveDirectLink(fileId);
      
      const response = await axios({
        url: downloadUrl,
        method: "GET",
        responseType: "stream",
        timeout: 120000,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        }
      });

      const writer = fs.createWriteStream(path);
      response.data.pipe(writer);

      await new Promise((resolve, reject) => {
        writer.on("finish", resolve);
        writer.on("error", reject);
      });

      const stats = fs.statSync(path);
      if (stats.size < 10000) {
        throw new Error("Downloaded file is too small");
      }

      api.sendMessage(
        {
          body: "পাপির দল 😤 হাত মারবি না কিন্তু 🥵🫵",
          attachment: fs.createReadStream(path)
        },
        threadID,
        () => fs.unlinkSync(path),
        messageID
      );

    } catch (err) {
      console.error("Download error:", err.message);
      api.sendMessage("❌ ভিডিও ডাউনলোড করতে সমস্যা হয়েছে!", threadID, messageID);
      if (fs.existsSync(path)) fs.unlinkSync(path);
    }
  }
};

async function getGoogleDriveDirectLink(fileId) {
  const url = "https://drive.google.com/uc?export=download&id=" + fileId;
  
  try {
    const res = await axios.get(url, {
      maxRedirects: 0,
      validateStatus: status => status >= 200 && status < 400,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
      }
    });

    if (typeof res.data === "string" && res.data.includes("confirm=")) {
      const confirmMatch = res.data.match(/confirm=([0-9A-Za-z_]+)/);
      if (confirmMatch) {
        return "https://drive.google.com/uc?export=download&confirm=" + confirmMatch[1] + "&id=" + fileId;
      }
    }

    if (res.headers.location) {
      return res.headers.location;
    }

    return url;
  } catch (err) {
    if (err.response && err.response.headers.location) {
      return err.response.headers.location;
    }
    return url;
  }
}
