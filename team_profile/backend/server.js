import express from "express";
import cors from "cors";

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

app.post("/api/login", (req, res) => {
  const { login, password } = req.body;

  if (login === "admin" && password === "admin") {
    return res.json({ ok: true, token: "mock-token-" + Date.now() });
  }

  res.status(401).json({ ok: false, error: "Неверный логин или пароль" });
});

app.listen(PORT, () => {
  console.log(`SAWALK backend запущен на http://localhost:${PORT}`);
});