const axios = require("axios");
const fs = require("fs");
const path = require("path");

const ACCESS_KEY = "ضع_مفتاحك_هنا"; // مفتاح Unsplash

// جلب الكلمات من قاعدة البيانات
async function getWords(username) {
  const res = await axios.get(`http://localhost:3000/words?username=${username}`);
  return res.data.map(w => w.word);
}

async function downloadImage(word) {
  try {
    const res = await axios.get(
      `https://api.unsplash.com/photos/random?query=${word}&client_id=${ACCESS_KEY}`
    );
    const imageUrl = res.data.urls.small;
    if (!imageUrl) return;

    const imgRes = await axios.get(imageUrl, { responseType: "arraybuffer" });
    fs.writeFileSync(path.join(__dirname, "images", `${word}.jpg`), imgRes.data);
    console.log(`✅ Saved ${word}.jpg`);
  } catch (err) {
    console.error(`❌ Error for ${word}:`, err.message);
  }
}

async function run() {
  const username = "Ahmed"; // أو اجلبه من localStorage في الواجهة
  const words = await getWords(username);
  for (const word of words) {
    await downloadImage(word);
  }
}

run();