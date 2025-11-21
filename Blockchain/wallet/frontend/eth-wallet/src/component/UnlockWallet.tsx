// src/components/UnlockWallet.tsx
import React, { useState, useEffect } from "react";
import { loadKeystore } from "../lib/store";
import { importFromKeystore } from "../lib/wallet";
import { useWallet } from "../Context/WalletContext";

export default function UnlockWallet() {
  const [password, setPassword] = useState("");
  const [keystoreJson, setKeystoreJson] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { setWallet } = useWallet();

  // On mount, load keystore from IndexedDB
  useEffect(() => {
    async function load() {
      const json = await loadKeystore("main");
      if (json) setKeystoreJson(json);
    }
    load();
  }, []);

  const handleUnlock = async () => {
    if (!keystoreJson) return setError("No wallet found. Please create or import.");
    try {
      const wallet = await importFromKeystore(keystoreJson, password);
      setWallet(wallet); // store in memory
      setError(null);
    } catch (err: any) {
      setError("Invalid password or corrupted keystore");
    }
  };

  if (!keystoreJson) {
    return <div>No wallet found. Please create or import a wallet first.</div>;
  }

  return (
    <div style={{ maxWidth: 500, margin: "24px auto" }}>
      <h2>Unlock Wallet</h2>
      <input
        type="password"
        placeholder="Enter password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        style={{ padding: 10, width: "100%", marginBottom: 12 }}
      />
      <button onClick={handleUnlock} style={{ padding: "10px 14px", borderRadius: 6 }}>
        Unlock
      </button>
      {error && <p style={{ color: "red", marginTop: 10 }}>{error}</p>}
    </div>
  );
}
