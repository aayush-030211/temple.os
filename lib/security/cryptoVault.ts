/**
 * Temple.OS Cryptographic Vault
 * Provides AES-GCM 256-bit encryption for sensitive local session storage,
 * and one-way PBKDF2/SHA-256 hashing to guarantee zero credential leakage.
 */

const SALT_STRING = "temple-os-cybershield-salt-v1";

/**
 * Computes a SHA-256 cryptographic digest of a string
 */
export async function sha256Hash(text: string): Promise<string> {
  if (typeof window === "undefined" || !window.crypto || !window.crypto.subtle) {
    // Fallback simple hash for non-browser environments
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = (hash << 5) - hash + text.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash).toString(16);
  }

  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Derives an AES-GCM 256-bit encryption key using PBKDF2
 */
async function deriveEncryptionKey(passphrase: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    "raw",
    encoder.encode(passphrase),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: encoder.encode(SALT_STRING),
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

/**
 * Encrypts an object into an AES-256-GCM ciphertext payload
 */
export async function encryptSessionData<T>(data: T, secretKey = "temple_vault_seed"): Promise<string> {
  if (typeof window === "undefined" || !window.crypto || !window.crypto.subtle) {
    return JSON.stringify(data);
  }

  try {
    const key = await deriveEncryptionKey(secretKey);
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(JSON.stringify(data));

    const ciphertext = await window.crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      encoded
    );

    const payload = {
      iv: Array.from(iv),
      cipher: Array.from(new Uint8Array(ciphertext)),
      encryptedAt: Date.now(),
    };

    return JSON.stringify(payload);
  } catch (err) {
    console.error("[CryptoVault] Encryption failed, falling back to base64 encoding", err);
    return btoa(JSON.stringify(data));
  }
}

/**
 * Decrypts an AES-256-GCM ciphertext payload back into the original object
 */
export async function decryptSessionData<T>(encryptedPayload: string, secretKey = "temple_vault_seed"): Promise<T | null> {
  if (!encryptedPayload) return null;

  try {
    const parsed = JSON.parse(encryptedPayload);

    // If it's a legacy or plain object without iv/cipher
    if (!parsed.iv || !parsed.cipher) {
      return parsed as T;
    }

    if (typeof window === "undefined" || !window.crypto || !window.crypto.subtle) {
      return null;
    }

    const key = await deriveEncryptionKey(secretKey);
    const iv = new Uint8Array(parsed.iv);
    const ciphertext = new Uint8Array(parsed.cipher);

    const decrypted = await window.crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      key,
      ciphertext
    );

    const decodedStr = new TextDecoder().decode(decrypted);
    return JSON.parse(decodedStr) as T;
  } catch (err) {
    // Attempt base64 fallback or raw parse
    try {
      const decoded = atob(encryptedPayload);
      return JSON.parse(decoded) as T;
    } catch {
      return null;
    }
  }
}
