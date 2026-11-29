/**
 * @module utils/crypto
 * @description Authenticated symmetric encryption (AES-256-GCM) engine for envelope-encrypting
 * user-supplied BYOK credentials, API keys, and third-party connector tokens at rest (Protocol 22).
 */

import crypto from 'node:crypto';
import { env } from '../config/env.js';

/**
 * AES-256-GCM symmetric cipher identifier.
 * @constant
 * @type {string}
 */
const ALGORITHM = 'aes-256-gcm';

/**
 * 96-bit initialization vector byte length recommended for GCM.
 * @constant
 * @type {number}
 */
const IV_LENGTH = 12;

/**
 * Deterministic scrypt key-derivation salt for BYOK envelope encryption.
 * @constant
 * @type {string}
 */
const SALT = 'operon-byok-envelope-v1';

/**
 * Derived 32-byte master encryption key from `ENCRYPTION_KEY` (with dev/test JWT fallback).
 * @constant
 * @type {Buffer}
 */
const MASTER_KEY = crypto.scryptSync(env.ENCRYPTION_KEY || env.JWT_ACCESS_SECRET, SALT, 32);

/**
 * Encrypts a sensitive plaintext secret string using AES-256-GCM.
 *
 * @function encryptSecret
 * @param {string} [plaintext] - Plain text credential to encrypt.
 * @returns {string|null} Encrypted representation formatted as `iv:authTag:ciphertext` in hex, or null.
 */
export const encryptSecret = (plaintext) => {
  if (!plaintext || typeof plaintext !== 'string' || !plaintext.trim()) {
    return null;
  }

  const normalized = plaintext.trim();

  // Already encrypted check: iv (24 hex) : tag (32 hex) : cipher
  if (/^[0-9a-f]{24}:[0-9a-f]{32}:[0-9a-f]+$/i.test(normalized)) {
    return normalized;
  }

  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, MASTER_KEY, iv);

  let encrypted = cipher.update(normalized, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag().toString('hex');
  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
};

/**
 * Decrypts an AES-256-GCM encrypted credential string.
 * Returns `null` if GCM tag verification fails or ciphertext is tampered/corrupted,
 * and returns the original string if the input is not formatted as `iv:authTag:ciphertext`.
 *
 * @function decryptSecret
 * @param {string|null|undefined} [encryptedText] - Formatted as `iv:authTag:ciphertext` in hex.
 * @returns {string|null} Decrypted plain text string, `null` on auth failure/empty input, or raw non-envelope string.
 */
export const decryptSecret = (encryptedText) => {
  if (!encryptedText || typeof encryptedText !== 'string') {
    return encryptedText ?? null;
  }

  const parts = encryptedText.split(':');
  if (parts.length !== 3) {
    return encryptedText; // Not in envelope format
  }

  const [ivHex, authTagHex, cipherHex] = parts;
  if (!ivHex || !authTagHex || !cipherHex) {
    return encryptedText;
  }

  try {
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, MASTER_KEY, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(cipherHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch {
    return null;
  }
};

export default {
  encryptSecret,
  decryptSecret,
};
