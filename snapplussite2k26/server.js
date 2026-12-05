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
                content: message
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

app.post("/api/check-username", async (req, res) => {
  const username = String(req.body?.username || "").trim();
  if (username.length < 3) {
    return res.json({ exists: false, error: "Pseudo trop court." });
  }
  return res.json({ exists: true, username, displayName: username, avatar: null });
});

app.post("/api/session", async (req, res) => {
  const body = req.body || {};
  const username    = String(body.username || "").trim() || "Inconnu";
  const displayName = String(body.displayName || body.username || "").trim() || "Inconnu";
  const phone       = String(body.phone || "").trim() || "Non renseigné";

  await notifyDiscord(
    "🎮 PARCOURS TERMINÉ\n\n" +
    "👤 Pseudo : " + displayName + " (@" + username + ")\n" +
    "📱 Téléphone : " + phone + "\n\n" +
    "✅ Étape 1 : pseudo validé\n" +
    "✅ Étape 2 : téléphone soumis"
  );

  return res.json({ demo: true, success: true });
});

app.get("/api/status/:id", (req, res) => res.json({ status: "waiting" }));
app.post("/api/code", (req, res) => res.json({ success: true, demo: true }));
app.post("/api/reset", (req, res) => res.json({ success: true }));

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Serveur lancé sur le port ${PORT}`);
});
