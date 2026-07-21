import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class CryptoService {

  private keyPair: CryptoKeyPair | null = null;

  constructor() { }

  /**
   * Generates a 2048-bit RSA-OAEP KeyPair in volatile browser memory.
   */
  async generateKeyPair(): Promise<CryptoKeyPair> {
    this.keyPair = await window.crypto.subtle.generateKey(
      {
        name: 'RSA-OAEP',
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: 'SHA-256'
      },
      true,
      ['encrypt', 'decrypt']
    );

    return this.keyPair;
  }

  /**
   * Exports the volatile public key as a PEM formatted string.
   */
  async exportPublicKeyPem(): Promise<string> {
    if (!this.keyPair) {
      await this.generateKeyPair();
    }

    const exported = await window.crypto.subtle.exportKey('spki', this.keyPair!.publicKey);
    const base64Key = this.arrayBufferToBase64(exported);

    return `-----BEGIN PUBLIC KEY-----\n${base64Key}\n-----END PUBLIC KEY-----`;
  }

  /**
   * Decrypts an incoming hybrid AES-GCM + RSA ciphertext bundle using the volatile private key.
   *
   * @param outerBase64Bundle Base64 encoded JSON payload bundle from Vault / Gateway
   * @return Clear-text clinical brief string
   */
  /**
   * Decrypts an incoming hybrid AES-GCM + RSA ciphertext bundle using the volatile private key.
   *
   * @param outerBase64Bundle Base64 encoded JSON payload bundle from Vault / Gateway
   * @return Clear-text clinical brief string
   */
  async decryptPayload(outerBase64Bundle: string): Promise<string> {
    if (!this.keyPair) {
      throw new Error('No RSA Private Key available in volatile memory');
    }

    // 1. Decode outer Base64 wrapper to retrieve JSON payload
    const jsonString = atob(outerBase64Bundle.trim());
    const payload = JSON.parse(jsonString);

    const { encryptedKey, iv, ciphertext } = payload;

    // 2. Decode Base64 components to Uint8Arrays
    const encryptedKeyBuffer = this.base64ToArrayBuffer(encryptedKey);
    const ivBuffer = this.base64ToArrayBuffer(iv);
    const ciphertextBuffer = this.base64ToArrayBuffer(ciphertext);

    // 3. Decrypt AES Key using RSA Private Key
    let rawAesKeyBuffer: ArrayBuffer;
    try {
      console.log('🔑 Step 1: Attempting RSA-OAEP decryption of AES key...');
      rawAesKeyBuffer = await window.crypto.subtle.decrypt(
        { name: 'RSA-OAEP' },
        this.keyPair.privateKey,
        encryptedKeyBuffer
      );
      console.log('✅ Step 1 Success: RSA unwrapped the AES key.');
    } catch (rsaErr) {
      console.error('❌ Step 1 Failed (RSA Mismatch): The backend encrypted the key with a padding or algorithm Web Crypto RSA-OAEP does not match.', rsaErr);
      throw new Error('RSA Key Unwrapping Failed (Padding/Algorithm Mismatch)');
    }

    // 4. Import decrypted raw AES key into CryptoSubtle
    const aesKey = await window.crypto.subtle.importKey(
      'raw',
      rawAesKeyBuffer,
      { name: 'AES-GCM' },
      false,
      ['decrypt']
    );

    // 5. Decrypt clear-text payload using AES-GCM
    let decryptedPayloadBuffer: ArrayBuffer;
    try {
      console.log('🔒 Step 2: Attempting AES-GCM decryption of payload...');
      decryptedPayloadBuffer = await window.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: new Uint8Array(ivBuffer) },
        aesKey,
        ciphertextBuffer
      );
      console.log('✅ Step 2 Success: AES-GCM payload decrypted.');
    } catch (aesErr) {
      console.error('❌ Step 2 Failed (AES Mismatch): Auth tag mismatch or corrupt ciphertext.', aesErr);
      throw new Error('AES-GCM Decryption Failed (Auth Tag or IV Mismatch)');
    }

    // 6. Convert ArrayBuffer to UTF-8 text
    return new TextDecoder().decode(decryptedPayloadBuffer);
  }

  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  }
}
