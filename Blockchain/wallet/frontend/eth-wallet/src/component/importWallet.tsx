// src/components/ImportWallet.tsx
import React, { useState } from "react";
import { importFromMnemonic, importFromPrivateKey, importFromKeystore, encryptWallet, makeKeystoreFilename } from "../lib/wallet";
import { saveKeystore } from "../lib/store";

type ImportType = "mnemonic" | "privateKey" | "keystore";

export default function ImportWallet() {
  const [importType, setImportType] = useState<ImportType>("mnemonic");
  const [mnemonic, setMnemonic] = useState("");
  const [privateKey, setPrivateKey] = useState("");
  const [keystoreJson, setKeystoreJson] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [address, setAddress] = useState<string | null>(null);

  const handleImport = async () => {
    setError(null);
    setLoading(true);
    try {
      let wallet;
      switch (importType) {
        case "mnemonic":
          if (!mnemonic) throw new Error("Enter mnemonic phrase");
          wallet = importFromMnemonic(mnemonic.trim(), 0);
          break;
        case "privateKey":
          if (!privateKey) throw new Error("Enter private key");
          wallet = importFromPrivateKey(privateKey.trim());
          break;
        case "keystore":
          if (!keystoreJson || !password) throw new Error("Provide keystore JSON and password");
          wallet = await importFromKeystore(keystoreJson, password);
          break;
      }

      setAddress(wallet.address);

      // Encrypt & store locally for session persistence
      const pw = password || prompt("Set a password to encrypt your imported wallet") || "";
      if (!pw) throw new Error("Password required to encrypt wallet");

      const json = await encryptWallet(wallet, pw);
      await saveKeystore("main", json);

      // Offer download
      const filename = makeKeystoreFilename(wallet.address.replace("0x", ""));
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);

    } catch (e: any) {
      setError(e?.message || "Import failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 700, margin: "24px auto", fontFamily: '"Segoe UI", Roboto, system-ui, -apple-system, sans-serif' }}>
      <h1 style={{ fontSize: 22 }}>Import Wallet</h1>
      <p style={{ color: "#444" }}>Import an existing wallet using mnemonic, private key, or keystore JSON.</p>

      {/* Import Type Selector */}
      <div style={{ marginBottom: 18 }}>
        <select value={importType} onChange={(e) => setImportType(e.target.value as ImportType)} style={{ padding: 8, borderRadius: 6 }}>
          <option value="mnemonic">Mnemonic</option>
          <option value="privateKey">Private Key</option>
          <option value="keystore">Keystore JSON</option>
        </select>
      </div>

      {/* Inputs based on import type */}
      {importType === "mnemonic" && (
        <textarea
          placeholder="Enter your 12/24-word seed phrase"
          value={mnemonic}
          onChange={(e) => setMnemonic(e.target.value)}
          style={{ width: "100%", minHeight: 80, padding: 10, borderRadius: 6, border: "1px solid #e5e7eb" }}
        />
      )}

      {importType === "privateKey" && (
        <input
          type="text"
          placeholder="Enter your private key (0x...)"
          value={privateKey}
          onChange={(e) => setPrivateKey(e.target.value)}
          style={{ width: "100%", padding: 10, borderRadius: 6, border: "1px solid #e5e7eb" }}
        />
      )}

      {importType === "keystore" && (
        <>
          <textarea
            placeholder="Paste your keystore JSON here"
            value={keystoreJson}
            onChange={(e) => setKeystoreJson(e.target.value)}
            style={{ width: "100%", minHeight: 80, padding: 10, borderRadius: 6, border: "1px solid #e5e7eb", marginBottom: 8 }}
          />
          <input
            type="password"
            placeholder="Password for keystore"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ width: "100%", padding: 10, borderRadius: 6, border: "1px solid #e5e7eb" }}
          />
        </>
      )}

      <div style={{ marginTop: 12 }}>
        <button
          disabled={loading}
          onClick={handleImport}
          style={{ padding: "10px 14px", background: "#2563eb", color: "white", border: "none", borderRadius: 8 }}
        >
          {loading ? "Importing..." : "Import Wallet"}
        </button>
      </div>

      {address && (
        <div style={{ marginTop: 16, padding: 12, background: "#ecfeff", border: "1px solid #a7f3d0", borderRadius: 6 }}>
          <strong>Wallet Address:</strong> <span style={{ fontFamily: "monospace" }}>{address}</span>
          <div style={{ marginTop: 8 }}>
            <button
              onClick={() => navigator.clipboard.writeText(address)}
              style={{ padding: "6px 10px", borderRadius: 6 }}
            >
              Copy Address
            </button>
          </div>
        </div>
      )}

      {error && (
        <div style={{ marginTop: 12, color: "white", background: "#ef4444", padding: 10, borderRadius: 6 }}>
          {error}
        </div>
      )}
    </div>
  );
}
