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
    <main className="container">
      <div className="panel stack" style={{ maxWidth: 420, margin: "80px auto" }}>
        <div>
          <div className="tag">Restricted</div>
          <h3>Enter Access Password</h3>
          <p className="note">This site is for internal use only.</p>
        </div>
        <input
          className="input"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <button className="button" onClick={submit}>
          Enter
        </button>
        {status ? <div className="note">{status}</div> : null}
      </div>
    </main>
  );
}
