// src/components/CreateWallet.tsx
import React, { useMemo, useState } from 'react';
import { createMnemonic, deriveWalletFromMnemonic, validateMnemonic, encryptWallet, makeKeystoreFilename } from '../lib/wallet';
import { saveKeystore } from '../lib/store';

type Step = 'generate' | 'confirm' | 'password' | 'done';

function pickRandomIndices(wordCount: number, count = 3) {
  const indices = new Set<number>();
  while (indices.size < count) {
    const idx = Math.floor(Math.random() * wordCount);
    indices.add(idx);
  }
  return Array.from(indices).sort((a, b) => a - b);
}

export default function CreateWallet() {
  // UI state
  const [mnemonic, setMnemonic] = useState<string>('');
  const [showSeed, setShowSeed] = useState(false);
  const [step, setStep] = useState<Step>('generate');
  const [confirmed, setConfirmed] = useState(false);
  const [confirmInputs, setConfirmInputs] = useState<Record<number, string>>({});
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [keystoreJson, setKeystoreJson] = useState<string | null>(null);
  const [address, setAddress] = useState<string | null>(null);

  // generate indices when mnemonic exists
  const confirmIndices = useMemo(() => {
    if (!mnemonic) return [];
    const words = mnemonic.trim().split(/\s+/);
    return pickRandomIndices(words.length, 3); // ask user 3 random words
  }, [mnemonic]);

  // Step: Generate new mnemonic
  const handleGenerate = () => {
    const m = createMnemonic(128); // 12 words
    setMnemonic(m);
    setShowSeed(true);
    setStep('generate');
    setConfirmed(false);
    setConfirmInputs({});
    setPassword('');
    setPasswordConfirm('');
    setKeystoreJson(null);
    setAddress(null);
    setError(null);
  };

  // Step: User confirms that they saved the seed (UX gate)
  const handleRevealConfirmed = () => {
    if (!mnemonic) return;
    setShowSeed(true);
    // Move to confirm step UI where we ask for words
    setStep('confirm');
  };

  // Handler for confirm inputs
  const handleConfirmChange = (index: number, value: string) => {
    setConfirmInputs(prev => ({ ...prev, [index]: value.trim().toLowerCase() }));
  };

  const handleVerifyConfirmation = () => {
    if (!mnemonic) return;
    const words = mnemonic.trim().split(/\s+/).map(w => w.toLowerCase());
    for (const idx of confirmIndices) {
      const expected = words[idx];
      const provided = (confirmInputs[idx] || '').trim().toLowerCase();
      if (expected !== provided) {
        setError(`Word #${idx + 1} did not match. Re-check your backup.`);
        return;
      }
    }
    setError(null);
    setConfirmed(true);
    setStep('password');
  };

  // Password length/care checks
  const validatePassword = (pw: string) => {
    if (pw.length < 8) return 'Password should be at least 8 characters';
    // add more password policy checks if desired
    return null;
  };

  // Encrypt wallet and save keystore
  const handleEncryptAndSave = async () => {
    setError(null);
    if (!mnemonic) return setError('Mnemonic missing');
    if (!confirmed) return setError('You must confirm your seed words first');
    const pwError = validatePassword(password);
    if (pwError) return setError(pwError);
    if (password !== passwordConfirm) return setError("Password confirmation doesn't match");
    setLoading(true);
    try {
      // derive wallet (index 0)
        const wallet = deriveWalletFromMnemonic(mnemonic, 0);
        setAddress(wallet.address);

        // encrypt locally
        const json = await encryptWallet(wallet, password);

      await saveKeystore('main', json);
      setKeystoreJson(json);

      // Offer keystore as downloadable file
      // create a blob and download
      const filename = makeKeystoreFilename(wallet.address.replace('0x', ''));
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);

      setStep('done');
      // IMPORTANT: For security, clear the mnemonic from UI state after success if you want:
      // setMnemonic('');
    } catch (e: any) {
      console.error(e);
      setError(e?.message || 'Encryption failed');
    } finally {
      setLoading(false);
    }
  };

  // Minimal UI helpers
  const wordArray = mnemonic ? mnemonic.trim().split(/\s+/) : [];

  return (
    <div style={{ maxWidth: 820, margin: '24px auto', fontFamily: '"Segoe UI", Roboto, system-ui, -apple-system, sans-serif' }}>
      <h1 style={{ fontSize: 22, marginBottom: 8 }}>Create Wallet (Seed & Keystore)</h1>
      <p style={{ color: '#444' }}>
        This flow creates a new BIP-39 seed (mnemonic), asks you to confirm it, then encrypts the derived
        wallet keystore locally with a password. The keystore is saved in your browser (<strong>IndexedDB</strong>)
        and a downloadable file is offered. <em>No secret leaves your device.</em>
      </p>

      <div style={{ marginTop: 18 }}>
        <button onClick={handleGenerate} style={{ padding: '10px 14px', borderRadius: 8, background: '#2563eb', color: 'white', border: 'none', cursor: 'pointer' }}>
          Generate New Wallet
        </button>
      </div>

      {mnemonic && (
        <div style={{ marginTop: 20, border: '1px solid #e5e7eb', borderRadius: 8, padding: 16, background: '#fff' }}>
          <h2 style={{ fontSize: 16, margin: 0 }}>Your Seed Phrase</h2>
          <p style={{ marginTop: 8, fontSize: 13, color: '#666' }}>
            Keep it secret. Keep it safe. Copying is disabled in this UI. Write the words down in the correct order.
          </p>

          <div style={{ marginTop: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {wordArray.map((w, i) => (
                <div key={i} style={{ padding: 10, border: '1px dashed #d1d5db', borderRadius: 6, userSelect: 'none', background: '#fafafa' }}>
                  <div style={{ fontSize: 12, color: '#444' }}><strong>{i + 1}.</strong></div>
                  <div style={{ marginTop: 6, fontSize: 15, letterSpacing: 0.2, wordBreak: 'break-word' }}>{showSeed ? w : '•••••'}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ marginTop: 12 }}>
            {!showSeed && (
              <button onClick={() => setShowSeed(true)} style={{ marginRight: 8, padding: '8px 12px', borderRadius: 6 }}>
                Reveal Seed (show once)
              </button>
            )}
            <button onClick={handleRevealConfirmed} style={{ padding: '8px 12px', borderRadius: 6, background: '#059669', color: 'white', border: 'none' }}>
              I saved my seed — Confirm
            </button>
          </div>
        </div>
      )}

      {/* Confirm step */}
      {step === 'confirm' && mnemonic && (
        <div style={{ marginTop: 18, border: '1px solid #fde68a', background: '#fffbeb', padding: 16, borderRadius: 8 }}>
          <h3 style={{ margin: 0 }}>Confirm your seed</h3>
          <p style={{ color: '#7c2d12' }}>Enter the words for the positions below to confirm you backed up the seed correctly.</p>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {confirmIndices.map((idx) => (
              <div key={idx} style={{ minWidth: 220 }}>
                <label style={{ display: 'block', fontSize: 13, color: '#444' }}>Word #{idx + 1}</label>
                <input
                  type="text"
                  value={confirmInputs[idx] || ''}
                  onChange={(e) => handleConfirmChange(idx, e.target.value)}
                  placeholder={`Enter word #${idx + 1}`}
                  style={{ width: '100%', padding: '10px', borderRadius: 6, border: '1px solid #e5e7eb' }}
                />
              </div>
            ))}
          </div>

          <div style={{ marginTop: 12 }}>
            <button onClick={handleVerifyConfirmation} style={{ padding: '8px 12px', background: '#6b21a8', color: 'white', border: 'none', borderRadius: 6 }}>
              Verify
            </button>
          </div>
        </div>
      )}

      {/* Password step */}
      {step === 'password' && (
        <div style={{ marginTop: 18, border: '1px solid #e6f4ff', background: '#f8fafc', padding: 16, borderRadius: 8 }}>
          <h3 style={{ margin: 0 }}>Encrypt keystore — set a strong password</h3>
          <p style={{ color: '#334155' }}>This password is used to encrypt the keystore JSON locally (scrypt + AES). We never transmit your seed or password to a server.</p>

          <div style={{ marginTop: 12, display: 'grid', gap: 10 }}>
            <div>
              <label style={{ display: 'block', fontSize: 13 }}>Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} style={{ padding: 10, width: '100%', borderRadius: 6, border: '1px solid #e5e7eb' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 13 }}>Confirm Password</label>
              <input type="password" value={passwordConfirm} onChange={(e) => setPasswordConfirm(e.target.value)} style={{ padding: 10, width: '100%', borderRadius: 6, border: '1px solid #e5e7eb' }} />
            </div>
          </div>

          <div style={{ marginTop: 12 }}>
            <button disabled={loading} onClick={handleEncryptAndSave} style={{ padding: '10px 14px', background: '#0ea5e9', color: 'white', border: 'none', borderRadius: 8 }}>
              {loading ? 'Encrypting...' : 'Encrypt & Save Keystore'}
            </button>
          </div>
        </div>
      )}

      {/* Done */}
      {step === 'done' && keystoreJson && (
        <div style={{ marginTop: 18, padding: 16, borderRadius: 8, background: '#ecfeff', border: '1px solid #a7f3d0' }}>
          <h3 style={{ margin: 0 }}>Keystore saved</h3>
          <p style={{ color: '#064e3b' }}>
            Keystore encrypted and saved to your browser. A download was offered automatically.
          </p>
          <div style={{ marginTop: 8 }}>
            <div><strong>Address:</strong> <span style={{ fontFamily: 'monospace' }}>{address}</span></div>
            <div style={{ marginTop: 8 }}>
              <button onClick={() => {
                // allow user to copy address
                if (!address) return;
                navigator.clipboard.writeText(address);
              }} style={{ padding: '8px 12px', borderRadius: 6 }}>Copy Address</button>
            </div>
          </div>
        </div>
      )}

      {/* Errors */}
      {error && (
        <div style={{ marginTop: 12, color: 'white', background: '#ef4444', padding: 10, borderRadius: 6 }}>
          {error}
        </div>
      )}

      {/* Small footer */}
      <div style={{ marginTop: 14, fontSize: 12, color: '#6b7280' }}>
        Tip: Keep your seed offline (paper or hardware). If you lose your seed and password, funds are irrecoverable.
      </div>
    </div>
  );
}
