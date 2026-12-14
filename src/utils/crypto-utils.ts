import { createCipheriv, pbkdf2Sync, randomBytes } from "node:crypto";

// 共享加密常量 — 客户端 PasswordProtection.astro 中的内联脚本必须保持同步
// (tests/crypto.test.mjs fails the build if they drift).
export const CRYPTO_CONSTANTS = {
	// OWASP's minimum for PBKDF2-HMAC-SHA256. The ciphertext is public, so this
	// is the whole cost an offline attacker pays per password guess.
	PBKDF2_ITERATIONS: 600000,
	SALT_LENGTH: 16,
	IV_LENGTH: 12,
	AUTH_TAG_LENGTH: 16,
	KEY_LENGTH: 32,
	VERIFY_PREFIX: "MIZUKI-VERIFY:", // 验证前缀：正确解密后内容以此开头
} as const;

/**
 * 加密 HTML 内容
 *
 * 协议 v2：在明文前添加验证前缀，使客户端可以快速验证密码是否正确，
 * 无需等待完整 AES-GCM 解密失败。
 *
 * 输出格式：base64(salt[16] + iv[12] + authTag[16] + ciphertext)
 * 其中 ciphertext = AES-256-GCM-encrypt("MIZUKI-VERIFY:" + html)
 *
 * Salt and IV are random on every call. Do not derive them from the password:
 * the salt is published, so a password-derived salt lets anyone test a guess
 * with one hash instead of PBKDF2, and a deterministic IV reuses the GCM nonce
 * whenever an edited post is re-encrypted under the same password.
 */
export function encryptContent(html: string, password: string): string {
	const {
		PBKDF2_ITERATIONS,
		SALT_LENGTH,
		IV_LENGTH,
		KEY_LENGTH,
		VERIFY_PREFIX,
	} = CRYPTO_CONSTANTS;

	const plaintext = VERIFY_PREFIX + html;

	const salt = randomBytes(SALT_LENGTH);
	const iv = randomBytes(IV_LENGTH);
	const key = pbkdf2Sync(
		password,
		salt,
		PBKDF2_ITERATIONS,
		KEY_LENGTH,
		"sha256",
	);

	const cipher = createCipheriv("aes-256-gcm", key, iv);
	const encrypted = Buffer.concat([
		cipher.update(plaintext, "utf8"),
		cipher.final(),
	]);
	const authTag = cipher.getAuthTag();

	return Buffer.concat([salt, iv, authTag, encrypted]).toString("base64");
}
