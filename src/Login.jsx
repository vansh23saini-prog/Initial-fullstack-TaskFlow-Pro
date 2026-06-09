import React, { useState } from "react";

export default function Login({ onLogin, goToSignup }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submitLogin = async (event) => {
    event.preventDefault();
    setError("");

    try {
      const response = await fetch("http://localhost:5000/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Login failed");
        return;
      }

      onLogin(data);
    } catch (error) {
      setError("Backend server is not running. Start it with: npm run server");
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Smart Task Manager</h1>
        <p>Login to manage your tasks and personal Kanban board.</p>

        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={submitLogin}>
          <label>Email</label>
          <input
            type="email"
            placeholder="Enter email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Enter password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          <button type="submit">Login</button>
        </form>

        <p className="auth-switch">
          New user? <button onClick={goToSignup}>Create account</button>
        </p>
      </div>
    </div>
  );
}
