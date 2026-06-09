import React, { useEffect, useState } from "react";
import SmartTaskManager from "./SmartTaskManager.jsx";
import Login from "./Login.jsx";
import Signup from "./Signup.jsx";

export default function App() {
  const [page, setPage] = useState("login");
  const [token, setToken] = useState(localStorage.getItem("stm_token"));
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("stm_user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  useEffect(() => {
    if (token) {
      localStorage.setItem("stm_token", token);
    } else {
      localStorage.removeItem("stm_token");
    }

    if (user) {
      localStorage.setItem("stm_user", JSON.stringify(user));
    } else {
      localStorage.removeItem("stm_user");
    }
  }, [token, user]);

  const handleAuth = (data) => {
    setToken(data.token);
    setUser(data.user);
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setPage("login");
  };

  if (token && user) {
    return <SmartTaskManager token={token} user={user} onLogout={handleLogout} />;
  }

  if (page === "signup") {
    return <Signup onSignup={handleAuth} goToLogin={() => setPage("login")} />;
  }

  return <Login onLogin={handleAuth} goToSignup={() => setPage("signup")} />;
}
