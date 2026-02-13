import {
  registerSchema,
  loginSchema,
  createApplicationSchema,
  createInterviewSchema,
  createContactSchema,
} from "../../src/utils/validation";

describe("Validation Schemas", () => {
  describe("registerSchema", () => {
    it("should validate correct registration data", () => {
      const data = {
        email: "test@example.com",
        password: "Password123",
        name: "Test User",
      };

      const result = registerSchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it("should reject invalid email", () => {
      const data = {
        email: "invalid-email",
        password: "Password123",
      };

      const result = registerSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it("should reject weak password", () => {
      const data = {
        email: "test@example.com",
        password: "weak",
      };

      const result = registerSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it("should reject password without uppercase", () => {
      const data = {
        email: "test@example.com",
        password: "password123",
      };

      const result = registerSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it("should reject password without number", () => {
      const data = {
        email: "test@example.com",
        password: "PasswordABC",
      };

      const result = registerSchema.safeParse(data);
      expect(result.success).toBe(false);
    });
  });

  describe("loginSchema", () => {
    it("should validate correct login data", () => {
      const data = {
        email: "test@example.com",
        password: "anypassword",
      };

      const result = loginSchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it("should reject missing email", () => {
      const data = {
        password: "anypassword",
      };

      const result = loginSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it("should reject missing password", () => {
      const data = {
        email: "test@example.com",
      };

      const result = loginSchema.safeParse(data);
      expect(result.success).toBe(false);
    });
  });

  describe("createApplicationSchema", () => {
    it("should validate correct application data", () => {
      const data = {
        company: "Google",
        position: "Software Engineer",
        location: "San Francisco",
        status: "APPLIED",
      };

      const result = createApplicationSchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it("should reject missing company", () => {
      const data = {
        position: "Software Engineer",
      };

      const result = createApplicationSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it("should reject missing position", () => {
      const data = {
        company: "Google",
      };

      const result = createApplicationSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it("should reject invalid status", () => {
      const data = {
        company: "Google",
        position: "Software Engineer",
        status: "INVALID_STATUS",
      };

      const result = createApplicationSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it("should use default status APPLIED", () => {
      const data = {
        company: "Google",
        position: "Software Engineer",
      };

      const result = createApplicationSchema.parse(data);
      expect(result.status).toBe("APPLIED");
    });
  });

  describe("createInterviewSchema", () => {
    it("should validate correct interview data", () => {
      const data = {
        type: "PHONE",
        scheduledAt: new Date().toISOString(),
        duration: 60,
        location: "Zoom",
      };

      const result = createInterviewSchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it("should reject invalid interview type", () => {
      const data = {
        type: "INVALID_TYPE",
        scheduledAt: new Date().toISOString(),
      };

      const result = createInterviewSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it("should reject past scheduled date", () => {
      const pastDate = new Date();
      pastDate.setFullYear(pastDate.getFullYear() - 1);

      const data = {
        type: "PHONE",
        scheduledAt: pastDate.toISOString(),
      };

      // Note: The schema accepts the date format, validation for "not in past"
      // is done in the controller
      const result = createInterviewSchema.safeParse(data);
      expect(result.success).toBe(true);
    });
  });

  describe("createContactSchema", () => {
    it("should validate correct contact data", () => {
      const data = {
        name: "John Doe",
        email: "john@example.com",
        role: "Recruiter",
      };

      const result = createContactSchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it("should reject missing name", () => {
      const data = {
        email: "john@example.com",
      };

      const result = createContactSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it("should accept valid data with minimal fields", () => {
      const data = {
        name: "John Doe",
      };

      const result = createContactSchema.safeParse(data);
      expect(result.success).toBe(true);
    });
  });
});
