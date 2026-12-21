import Cryptr from "cryptr";
import { cryptrPassword } from "../../config.js";

const cryptr = () => new Cryptr(cryptrPassword);

export const encryptSecret = (value) => cryptr().encrypt(value);

/** Decrypts a stored token. Rows written by the first Retenzy-new version hold plaintext. */
export const readSecret = (value) => {
  if (!value) return null;
  try {
    return cryptr().decrypt(value);
  } catch {
    return value;
  }
};
