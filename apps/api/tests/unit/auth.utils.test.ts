import {
  hashPassword,
  comparePassword,
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  generateTokens,
} from "../../src/utils/auth";

describe("Auth Utils", () => {
  describe("Password Hashing", () => {
    it("should hash password correctly", async () => {
      const password = "TestPassword123";
      const hashed = await hashPassword(password);

      expect(hashed).toBeDefined();
      expect(hashed).not.toBe(password);
      expect(hashed.length).toBeGreaterThan(20);
    });

    it("should verify correct password", async () => {
      const password = "TestPassword123";
      const hashed = await hashPassword(password);
      const isValid = await comparePassword(password, hashed);

      expect(isValid).toBe(true);
    });

    it("should reject incorrect password", async () => {
      const password = "TestPassword123";
      const wrongPassword = "WrongPassword123";
      const hashed = await hashPassword(password);
      const isValid = await comparePassword(wrongPassword, hashed);

      expect(isValid).toBe(false);
    });
  });

  describe("Token Generation", () => {
    const userId = "user-123";
    const email = "test@example.com";

    it("should generate access token", () => {
      const token = generateAccessToken({ userId, email });

      expect(token).toBeDefined();
      expect(typeof token).toBe("string");
      expect(token.split(".")).toHaveLength(3); // JWT has 3 parts
    });

    it("should generate refresh token", () => {
      const token = generateRefreshToken({ userId, email });

      expect(token).toBeDefined();
      expect(typeof token).toBe("string");
      expect(token.split(".")).toHaveLength(3);
    });

    it("should generate both tokens", () => {
      const tokens = generateTokens(userId, email);

      expect(tokens.accessToken).toBeDefined();
      expect(tokens.refreshToken).toBeDefined();
      expect(tokens.accessToken).not.toBe(tokens.refreshToken);
    });
  });

  describe("Token Verification", () => {
    const userId = "user-123";
    const email = "test@example.com";

    it("should verify valid access token", () => {
      const token = generateAccessToken({ userId, email });
      const decoded = verifyAccessToken(token);

      expect(decoded.userId).toBe(userId);
      expect(decoded.email).toBe(email);
      expect(decoded.type).toBe("access");
    });

    it("should verify valid refresh token", () => {
      const token = generateRefreshToken({ userId, email });
      const decoded = verifyRefreshToken(token);

      expect(decoded.userId).toBe(userId);
      expect(decoded.email).toBe(email);
      expect(decoded.type).toBe("refresh");
    });

    it("should throw error for invalid token", () => {
      expect(() => verifyAccessToken("invalid-token")).toThrow();
    });

    it("should throw error for tampered token", () => {
      const token = generateAccessToken({ userId, email });
      const tamperedToken = token.slice(0, -10) + "tampered123";

      expect(() => verifyAccessToken(tamperedToken)).toThrow();
    });
  });
});
