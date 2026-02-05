"use client";

import { useState } from "react";

export default function GatePage() {
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("");

  const submit = async () => {
    setStatus("");
    const response = await fetch("/api/gate/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password })
    });

    const data = await response.json();
    if (!response.ok) {
      setStatus(data.error ?? "Access denied.");
      return;
    }

    window.location.href = "/";
  };

  return (
    <main className="dashboard" style={{ gridTemplateColumns: "1fr" }}>
      <section className="panel stack" style={{ maxWidth: 460, margin: "80px auto" }}>
        <div className="hero-brand">
          <div className="logo">MHS</div>
          <div>
            <p className="eyebrow">CTE AI Agent</p>
            <h3>Enter Access Password</h3>
            <p className="note">This dashboard is for Milton Hershey School CTE staff.</p>
          </div>
        </div>
        <input
          className="input"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <button className="button" onClick={submit}>
          Enter Dashboard
        </button>
        {status ? <div className="note">{status}</div> : null}
      </section>
    </main>
  );
}
