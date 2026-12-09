import { EncryptedPayload, FolderKdfMetadata, FolderRecord, LinkRecord } from '../types/bookmark';

export const DEFAULT_PBKDF2_ITERATIONS = 210000;

export interface PrivateFolderDecryptedContent {
  folders: Record<string, FolderRecord>;
  links: Record<string, LinkRecord>;
}

export interface DerivedFolderCrypto {
  aesKey: CryptoKey;
  kdf: FolderKdfMetadata;
}

function getCryptoApi(): Crypto {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    return window.crypto;
  }
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.subtle) {
    return globalThis.crypto;
  }
  throw new Error('Web Crypto API (crypto.subtle) is required for encrypted private folders.');
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex: string): Uint8Array {
  const clean = hex.trim();
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function fromBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function generateRandomHex(byteLength = 16): string {
  const cryptoApi = getCryptoApi();
  const buffer = new Uint8Array(byteLength);
  cryptoApi.getRandomValues(buffer);
  return toHex(buffer);
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Derive a non-extractable AES-GCM 256-bit key and a separate verification hash
 * from the user's password using PBKDF2-HMAC-SHA256.
 * Plaintext passwords are never stored.
 */
export async function deriveFolderCryptoMaterial(
  password: string,
  existingSaltHex?: string,
  iterations = DEFAULT_PBKDF2_ITERATIONS
): Promise<DerivedFolderCrypto> {
  const cryptoApi = getCryptoApi();
  const saltHex = existingSaltHex || generateRandomHex(16);
  const saltBytes = fromHex(saltHex);

  const encoder = new TextEncoder();
  const passwordKey = await cryptoApi.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  // Derive 512 bits: 256 bits for AES-GCM encryption key + 256 bits for verifier material
  const derivedBits = await cryptoApi.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations,
      hash: 'SHA-256',
    },
    passwordKey,
    512
  );

  const derivedBytes = new Uint8Array(derivedBits);
  const encryptionKeyBytes = derivedBytes.slice(0, 32);
  const verifierSeedBytes = derivedBytes.slice(32, 64);

  const aesKey = await cryptoApi.subtle.importKey(
    'raw',
    encryptionKeyBytes.buffer as ArrayBuffer,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );

  // Hash verifier half once more so verifier alone can never reveal the AES key
  const verifierDigest = await cryptoApi.subtle.digest(
    'SHA-256',
    verifierSeedBytes.buffer as ArrayBuffer
  );
  const verifier = toHex(new Uint8Array(verifierDigest));

  return {
    aesKey,
    kdf: {
      algorithm: 'PBKDF2',
      hash: 'SHA-256',
      iterations,
      salt: saltHex,
      verifier,
    },
  };
}

/**
 * Verify password against stored PBKDF2 KDF metadata and return the derived AES-GCM key if valid.
 */
export async function verifyAndDeriveFolderKey(
  password: string,
  kdf?: FolderKdfMetadata
): Promise<CryptoKey | null> {
  if (!kdf || !kdf.salt || !kdf.verifier || !password) return null;

  const derived = await deriveFolderCryptoMaterial(
    password,
    kdf.salt,
    kdf.iterations || DEFAULT_PBKDF2_ITERATIONS
  );

  if (!constantTimeEqual(derived.kdf.verifier, kdf.verifier)) {
    return null;
  }

  return derived.aesKey;
}

/**
 * Encrypt private folder subtree (nested folders + links) with AES-256-GCM.
 */
export async function encryptPrivateContent(
  content: PrivateFolderDecryptedContent,
  aesKey: CryptoKey
): Promise<EncryptedPayload> {
  const cryptoApi = getCryptoApi();
  const iv = new Uint8Array(12);
  cryptoApi.getRandomValues(iv);

  const plaintext = new TextEncoder().encode(JSON.stringify(content));
  const encryptedBuffer = await cryptoApi.subtle.encrypt(
    { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
    aesKey,
    plaintext
  );

  return {
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(encryptedBuffer)),
    updatedAt: Date.now(),
  };
}

/**
 * Decrypt private folder subtree using the verified AES-256-GCM key.
 */
export async function decryptPrivateContent(
  payload: EncryptedPayload | undefined,
  aesKey: CryptoKey
): Promise<PrivateFolderDecryptedContent> {
  if (!payload || !payload.iv || !payload.ciphertext) {
    return { folders: {}, links: {} };
  }

  const cryptoApi = getCryptoApi();
  const ivBytes = fromBase64(payload.iv);
  const cipherBytes = fromBase64(payload.ciphertext);

  const decryptedBuffer = await cryptoApi.subtle.decrypt(
    { name: 'AES-GCM', iv: ivBytes.buffer as ArrayBuffer },
    aesKey,
    cipherBytes.buffer as ArrayBuffer
  );

  const json = new TextDecoder().decode(decryptedBuffer);
  const parsed = JSON.parse(json);

  return {
    folders: parsed?.folders && typeof parsed.folders === 'object' ? parsed.folders : {},
    links: parsed?.links && typeof parsed.links === 'object' ? parsed.links : {},
  };
}
