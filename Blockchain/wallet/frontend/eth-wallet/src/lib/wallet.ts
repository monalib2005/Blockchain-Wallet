// src/lib/wallet.ts
import { HDNodeWallet, Wallet } from "ethers";
import * as bip39 from "bip39";
import { ethers } from "ethers";

let wallet: ethers.Wallet | null = null;

export function createMnemonic(strength = 128): string {
  // 128 -> 12 words, 256 -> 24 words
  return bip39.generateMnemonic(strength);
}

export function validateMnemonic(mnemonic: string): boolean {
  return bip39.validateMnemonic(mnemonic.trim());
}

export function deriveWalletFromMnemonic(mnemonic: string, index = 0): HDNodeWallet {
  const path = `m/44'/60'/0'/0/${index}`;
  const wallet = HDNodeWallet.fromPhrase(mnemonic, path);
  return wallet;
}

/**
 * Encrypt the wallet with a password and return keystore JSON.
 * Note: wallet.encrypt uses scrypt + AES. You can pass options for scrypt if desired.
 */
export async function encryptWallet(wallet: Wallet | HDNodeWallet, password: string): Promise<string> {
  // Both Wallet and HDNodeWallet have encrypt method, but TypeScript doesn't know this
  // Use type assertion or check for the method existence
  if (typeof (wallet as any).encrypt === 'function') {
    return await (wallet as any).encrypt(password);
  }
  throw new Error("Wallet does not support encryption");
}

/**
 * Utility to create a keystore filename for download
 */
export function makeKeystoreFilename(address: string) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  return `keystore-${address}-${timestamp}.json`;
}
/**
 * Import wallet from mnemonic (BIP-39 seed phrase)
 */
export function importFromMnemonic(mnemonic: string, index = 0): HDNodeWallet {
  const path = `m/44'/60'/0'/0/${index}`;
  return HDNodeWallet.fromPhrase(mnemonic.trim(), path);
}

/**
 * Import wallet from a raw private key
 */
/** Import wallet from raw private key (returns Wallet explicitly) */
export function importFromPrivateKey(privateKey: string): Wallet {
  return new Wallet(privateKey.trim());
}

/** Import wallet from keystore JSON (returns Wallet explicitly) */
export async function importFromKeystore(json: string, password: string): Promise<Wallet> {
  const importedWallet = await Wallet.fromEncryptedJson(json, password);
  return importedWallet as Wallet;
}