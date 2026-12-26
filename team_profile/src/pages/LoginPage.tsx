import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

const API_BASE = `${window.location.protocol}//${window.location.hostname}:3000`;

export default function LoginPage() {
  const navigate = useNavigate();
  const [login, setLogin] = useState(localStorage.getItem("rememberedLogin") ?? "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(Boolean(localStorage.getItem("rememberedLogin")));
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    try {
      const res = await fetch(`${API_BASE}/api/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password })
      });

      const data = await res.json();

      if (!res.ok || !data.ok) {
        setError(data.error || "Неверный логин или пароль");
        return;
      }

      if (remember) {
        localStorage.setItem("rememberedLogin", login);
      } else {
        localStorage.removeItem("rememberedLogin");
      }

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
          <div>
            Логин:<br />
            <input
              type="text"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              autoComplete="off"
              required
            />
          </div>

          <div>
            Пароль:<br />
            <div className="password-field">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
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
          </div>

          <div className="remember-row">
            <label className="remember-label">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              Запомнить меня
            </label>
          </div>

          {error && <div style={{ color: "red" }}>{error}</div>}
          <div>
            <button type="submit">Войти</button>
          </div>
        </form>
      </section>
    </div>
  );
}