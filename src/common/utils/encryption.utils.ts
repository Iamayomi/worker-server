import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "crypto";
import { EnvironmentConfig } from "@/config";

/**
 * EncryptionUtil
 * Symmetric AES-256-GCM encryption for sensitive fields such as Google OAuth
 * tokens. The 32-byte key is derived (sha256) from the configured
 * `google.token_encryption_key` (falls back to `jwt.secret`).
 * Payload format: `base64(iv):base64(authTag):base64(ciphertext)`.
 */
@Injectable()
export class EncryptionUtil {
  private readonly key: Buffer;

  constructor(configService: ConfigService<EnvironmentConfig>) {
    const secret =
      configService.get("google.token_encryption_key", { infer: true }) ||
      configService.get("jwt.secret", { infer: true }) ||
      "worker-dev-encryption-key";
    this.key = createHash("sha256").update(secret).digest();
  }

  encrypt(plainText: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", this.key, iv);
    const cipherText = Buffer.concat([
      cipher.update(plainText, "utf8"),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();
    return [
      iv.toString("base64"),
      authTag.toString("base64"),
      cipherText.toString("base64"),
    ].join(":");
  }

  decrypt(payload: string): string {
    const [ivB64, tagB64, dataB64] = payload.split(":");
    if (!ivB64 || !tagB64 || !dataB64) {
      throw new Error("Invalid encrypted payload");
    }
    const decipher = createDecipheriv(
      "aes-256-gcm",
      this.key,
      Buffer.from(ivB64, "base64"),
    );
    decipher.setAuthTag(Buffer.from(tagB64, "base64"));
    const plainText = Buffer.concat([
      decipher.update(Buffer.from(dataB64, "base64")),
      decipher.final(),
    ]);
    return plainText.toString("utf8");
  }
}
