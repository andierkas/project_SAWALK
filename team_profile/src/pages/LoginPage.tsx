import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

const API_BASE = "http://localhost:3001";

export default function LoginPage() {
  const navigate = useNavigate();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    try {
      const res = await fetch(`${API_BASE}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password })
      });

      const data = await res.json();

      if (!res.ok || !data.ok) {
        setError(data.error || "Неверный логин или пароль");
        return;
      }

      localStorage.setItem("token", data.token);
      navigate("/profile");
    } catch {
      setError("Не удалось подключиться к серверу");
    }
  };

  return (
    <div className="login-page">
      <div className="login-brand">
        <img className="brand-logo" src="/savok-logo.png" alt="САВОК" />
      </div>

      <section className="card login-card">
        <h2>Вход</h2>
        <form onSubmit={(e) => { void handleSubmit(e); }}>
          <p>
            Логин:<br />
            <input
              type="text"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              required
            />
          </p>
          <p>
            Пароль:<br />
            <div className="password-field">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
              >
                {showPassword ? "🙈" : "👀"}
              </button>
            </div>
          </p>
          {error && <p style={{ color: "red" }}>{error}</p>}
          <p>
            <button type="submit">Войти</button>
          </p>
        </form>
      </section>
    </div>
  );
}