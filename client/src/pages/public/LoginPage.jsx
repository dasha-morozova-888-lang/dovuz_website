import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const LoginPage = () => {
  const [isRegister, setIsRegister] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [lastName, setLastName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [patronymic, setPatronymic] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("учащийся");
  const [childEmail, setChildEmail] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const toggleMode = (mode) => {
    setIsRegister(mode);
    setError("");
  };


  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Неверный email или пароль");
      }

      localStorage.setItem("dovuz_token", data.token);
      login(data.user);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {

      const regResponse = await fetch("http://localhost:5000/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          last_name: lastName.trim(),
          first_name: firstName.trim(),
          patronymic: patronymic.trim() || null,
          phone: phone.trim(),
          password,
          role,
          child_email: role === "родитель" ? childEmail.trim() : null,
        }),
      });

      const regData = await regResponse.json();

      if (!regResponse.ok) {
        let errorMessage = "Ошибка при регистрации";
        if (typeof regData.detail === "string") {
          errorMessage = regData.detail;
        } else if (Array.isArray(regData.detail)) {
          errorMessage = "Пароль должен содержать не менее 6 символов";
        }
        throw new Error(errorMessage);
      }

      const loginResponse = await fetch("http://localhost:5000/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const loginData = await loginResponse.json();
      if (loginResponse.ok) {
        localStorage.setItem("dovuz_token", loginData.token);
        login(loginData.user);
        navigate("/dashboard");
      } else {
        setIsRegister(false);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">

        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${!isRegister ? "active" : ""}`}
            onClick={() => toggleMode(false)}
          >
            Вход
          </button>
          <button
            type="button"
            className={`auth-tab ${isRegister ? "active" : ""}`}
            onClick={() => toggleMode(true)}
          >
            Регистрация
          </button>
        </div>

        <h2 className="auth-title">
          {isRegister ? "Создание аккаунта" : "Вход в личный кабинет"}
        </h2>

        {error && <div className="auth-error">{error}</div>}

        <form className="auth-form" onSubmit={isRegister ? handleRegister : handleLogin}>
          {isRegister && (
            <>
              <div className="auth-field">
                <label>Кто регистрируется?</label>
                <select value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="учащийся">Учащийся</option>
                  <option value="родитель">Родитель</option>
                </select>
              </div>

              {role === "родитель" && (
                <div className="auth-field">
                  <label>Email ребёнка *</label>
                  <input
                    type="email"
                    placeholder="student@test.ru"
                    value={childEmail}
                    onChange={(e) => setChildEmail(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="auth-field">
                <label>Фамилия *</label>
                <input
                  type="text"
                  placeholder="Иванов"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                />
              </div>

              <div className="auth-field">
                <label>Имя *</label>
                <input
                  type="text"
                  placeholder="Иван"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                />
              </div>

              <div className="auth-field">
                <label>Отчество</label>
                <input
                  type="text"
                  placeholder="Иванович (необязательно)"
                  value={patronymic}
                  onChange={(e) => setPatronymic(e.target.value)}
                />
              </div>

              <div className="auth-field">
                <label>Телефон *</label>
                <input
                  type="tel"
                  placeholder="+7 (999) 123-45-67"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
            </>
          )}

          <div className="auth-field">
            <label>Email *</label>
            <input
              type="email"
              placeholder="example@mail.ru"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label>Пароль *</label>
            <input
              type="password"
              placeholder="Введите пароль"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="auth-submit-btn" disabled={loading}>
            {loading
              ? "Подождите..."
              : isRegister
              ? "Зарегистрироваться"
              : "Войти"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
