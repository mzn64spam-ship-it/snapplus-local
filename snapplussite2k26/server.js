
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(__dirname));

// Route de vérification en démonstration
app.post("/api/check-username", (req, res) => {
  res.json({
    success: true,
    message: "Vérification réussie"
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Serveur lancé sur le port ${PORT}`);
});
