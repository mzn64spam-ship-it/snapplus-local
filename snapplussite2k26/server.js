
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(__dirname));

// Vérification fictive pour la démonstration
app.post("/api/check-username", (req, res) => {
  res.json({
    success: true,
    message: "Vérification de démonstration réussie."
  });
});

// Route de statut fictive
app.get("/api/status/:id", (req, res) => {
  res.json({
    status: "demo",
    message: "Mode démonstration actif."
  });
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Serveur lancé sur le port ${PORT}`);
});
