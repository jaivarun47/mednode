/**
 * cryptoService.ts — Zero-Knowledge E2EE Engine
 *
 * Architectural constraint: The RSA private key MUST live exclusively in a
 * React useRef (volatile browser DOM memory). It must NEVER be written to
 * useState, localStorage, sessionStorage, Redux, Zustand, or any serializable store.
 *
 * Algorithm specifications (must match AsymmetricEncryptionService.java on Node A):
 *  - RSA-OAEP, 2048-bit modulus, e=65537, hash=SHA-256
 *  - AES-GCM, 256-bit key, 12-byte IV, 128-bit auth tag
 *  - RSA OAEP: OAEPParameterSpec SHA-256, MGF1 SHA-256 (NOT SHA-1 default)
 */

export async function generateKeyPair(): Promise<CryptoKeyPair> {
  return window.crypto.subtle.generateKey(
    {
      name: 'RSA-OAEP',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]), // e = 65537
      hash: 'SHA-256',
    },
    true,               // extractable = true (public key export only)
    ['encrypt', 'decrypt'],
  );
}

export async function exportPublicKeyPem(keyPair: CryptoKeyPair): Promise<string> {
  const exported = await window.crypto.subtle.exportKey('spki', keyPair.publicKey);
  const base64 = arrayBufferToBase64(exported);
  return `-----BEGIN PUBLIC KEY-----\n${base64}\n-----END PUBLIC KEY-----`;
}

/**
 * Decrypts the hybrid ciphertext bundle returned by Node A Vault.
 *
 * Expected format of outerBase64Bundle:
 *   Base64( JSON({ encryptedKey: string, iv: string, ciphertext: string }) )
 *
 * Where:
 *   encryptedKey = Base64(RSA-OAEP encrypted 256-bit AES key)
 *   iv           = Base64(12-byte random GCM nonce)
 *   ciphertext   = Base64(AES-GCM encrypted + auth-tagged payload)
 */
export async function decryptPayload(
  outerBase64Bundle: string,
  keyPair: CryptoKeyPair,
): Promise<string> {
  // 1. Decode outer Base64 wrapper
  const jsonString = atob(outerBase64Bundle.trim());
  const { encryptedKey, iv, ciphertext } = JSON.parse(jsonString) as {
    encryptedKey: string;
    iv: string;
    ciphertext: string;
  };

  // 2. RSA-OAEP — unwrap the AES key using the volatile private key
  let rawAesKeyBuffer: ArrayBuffer;
  try {
    rawAesKeyBuffer = await window.crypto.subtle.decrypt(
      { name: 'RSA-OAEP' },
      keyPair.privateKey,
      base64ToArrayBuffer(encryptedKey),
    );
  } catch (err) {
    throw new Error('RSA Key Unwrapping Failed — padding or algorithm mismatch');
  }

  // 3. Import decrypted AES key bytes as CryptoKey
  const aesKey = await window.crypto.subtle.importKey(
    'raw',
    rawAesKeyBuffer,
    { name: 'AES-GCM' },
    false,
    ['decrypt'],
  );

  // 4. AES-GCM — decrypt ciphertext and verify auth tag
  let decryptedBuffer: ArrayBuffer;
  try {
    decryptedBuffer = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: new Uint8Array(base64ToArrayBuffer(iv)) },
      aesKey,
      base64ToArrayBuffer(ciphertext),
    );
  } catch (err) {
    throw new Error('AES-GCM Decryption Failed — auth tag or IV mismatch');
  }

  return new TextDecoder().decode(decryptedBuffer);
}

// ─── Utilities ──────────────────────────────────────────────────
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}
