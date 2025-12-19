const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const bcrypt = require("bcrypt");
const bodyParser = require("body-parser");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(bodyParser.json());
app.use(cors());

// Statik dosyalar (public klasörü)
app.use(express.static(path.join(__dirname, "public")));

// SQLite DB
const db = new sqlite3.Database("./database.db");

// Tablolar: users, words, messages
db.run(`CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE,
  email TEXT UNIQUE,
  password TEXT,
  currentLevel INTEGER DEFAULT 1,
  finalPassed INTEGER DEFAULT 0
)`);

db.run(`CREATE TABLE IF NOT EXISTS words (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  word TEXT,
  translation_tr TEXT,
  translation_ar TEXT,
  sentence TEXT,
  type TEXT,
  level INTEGER
)`);

db.run(`CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  email TEXT,
  message TEXT,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
)`);

// Kullanıcı: kayıt
app.post("/register", async (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) {
    return res.json({ success: false, error: "Eksik bilgi gönderildi." });
  }
  try {
    const hashed = await bcrypt.hash(password, 10);
    db.run(
      "INSERT INTO users (username, email, password) VALUES (?, ?, ?)",
      [username, email, hashed],
      function (err) {
        if (err) return res.json({ success: false, error: "Kayıt başarısız: " + err.message });
        res.json({ success: true, message: "Kayıt başarılı!" });
      }
    );
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Kullanıcı: giriş
app.post("/login", (req, res) => {
  const { username, password } = req.body;
  db.get("SELECT * FROM users WHERE username = ?", [username], async (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user) return res.json({ success: false, message: "Kullanıcı bulunamadı" });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.json({ success: false, message: "Şifre yanlış" });
    res.json({
      success: true,
      username: user.username,
      currentLevel: user.currentLevel || 1,
      finalPassed: user.finalPassed || 0
    });
  });
});

// Profil: kullanıcı bilgisi (parolasız)
app.post("/profile", (req, res) => {
  const { username } = req.body;
  db.get(
    "SELECT username, currentLevel, finalPassed FROM users WHERE username = ?",
    [username],
    (err, user) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!user) return res.json({ success: false, message: "Kullanıcı bulunamadı" });
      res.json({
        success: true,
        username: user.username,
        currentLevel: user.currentLevel || 1,
        finalPassed: user.finalPassed || 0
      });
    }
  );
});

// Seviye güncelleme
app.post("/updateLevel", (req, res) => {
  const { username, newLevel } = req.body;
  db.run("UPDATE users SET currentLevel = ? WHERE username = ?", [newLevel, username], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, message: `Seviye ${newLevel} olarak güncellendi` });
  });
});

// Final durum güncelleme
app.post("/updateFinal", (req, res) => {
  const { username, passed } = req.body;
  db.run("UPDATE users SET finalPassed = ? WHERE username = ?", [passed ? 1 : 0, username], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, message: "Final sınav durumu güncellendi" });
  });
});

// Kelimeler: listeleme
app.get("/words", (req, res) => {
  db.all("SELECT * FROM words ORDER BY id ASC", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Kelime ekleme (opsiyonel)
app.post("/addWord", (req, res) => {
  const { word, translation_tr, translation_ar, sentence, type, level } = req.body;
  if (!word || (!translation_tr && !translation_ar)) {
    return res.json({ success: false, error: "Eksik kelime bilgisi." });
  }
  db.run(
    "INSERT INTO words (word, translation_tr, translation_ar, sentence, type, level) VALUES (?, ?, ?, ?, ?, ?)",
    [word, translation_tr || null, translation_ar || null, sentence || null, type || null, level || 1],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true, message: "Kelime eklendi!", id: this.lastID });
    }
  );
});

// İletişim: mesaj kaydı
app.post("/contact", (req, res) => {
  const { name, email, message } = req.body;
  if (!name || !email || !message) {
    return res.json({ success: false, error: "Eksik bilgi gönderildi." });
  }
  db.run(
    "INSERT INTO messages (name, email, message) VALUES (?, ?, ?)",
    [name, email, message],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true, message: "Mesajınız alındı. Teşekkürler!" });
    }
  );
});

// Sunucu başlat
app.listen(3000, () => {
  console.log("Server çalışıyor: http://localhost:3000");
});