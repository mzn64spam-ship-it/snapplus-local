
app.post("/api/check-username", (req, res) => {
  const username = String(req.body?.username || "").trim();

  if (username.length < 3) {
    return res.json({
      exists: false,
      error: "Pseudo trop court."
    });
  }

  res.json({
    exists: true,
    username: username,
    displayName: username,
    avatar: null
  });
});
