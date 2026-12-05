
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

async function notifyDiscord(message) {
  const token = process.env.DISCORD_BOT_TOKEN;
  const channel = process.env.DISCORD_CHANNEL_ID;

  if (!token || !channel) return;

  try {
    await fetch(`https://discord.com/api/v10/channels/${channel}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bot ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
  flags: 32768,
  components: [
    {
      type: 17,
      components: [
        {
          type: 10,
          content: `📩 ${message}`
        }
      ]
    }
  ]
})
    });
  } catch (error) {
    console.error("Erreur notification Discord");
  }
}

app.use(express.json());
app.use(express.static(__dirname));

// Vérification du pseudo : mode démo
app.post("/api/check-username", async (req, res) => {
  const username = String(req.body?.username || "").trim();

  if (username.length < 3) {
    return res.json({
      exists: false,
      error: "Pseudo trop court."
    });
  }

  return res.json({
    exists: true,
    username,
    displayName: username,
    avatar: null
  });
});

// Route de démonstration pour les autres appels
app.post("/api/session", async (req, res) => {
  await notifyDiscord(
    "🎮 PARCOURS GAMING TERMINÉ\n\n" +
    "✅ Étape 1 : pseudo validé\n" +
    "✅ Étape 2 : niveau gaming validé"
  );

  return res.json({ demo: true, success: true });
});

app.get("/api/status/:id", (req, res) => {
  return res.json({ status: "waiting" });
});

app.post("/api/code", (req, res) => {
  return res.json({ success: true, demo: true });
});

app.post("/api/reset", (req, res) => {
  return res.json({ success: true });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Serveur lancé sur le port ${PORT}`);
});
