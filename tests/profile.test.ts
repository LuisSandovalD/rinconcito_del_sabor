import { describe, expect, it } from "vitest";
import { passwordChangeSchema, profileInputSchema } from "@/lib/profile";

const profile = { firstName: " Luis ", lastName: "Sandoval", avatarUrl: null };
const passwords = { currentPassword: "OldPassword123", newPassword: "NewPassword456", confirmPassword: "NewPassword456" };

describe("staff profile", () => {
  it("normalizes names and accepts optional or valid phone numbers", () => {
    expect(profileInputSchema.parse(profile).firstName).toBe("Luis");
    expect(profileInputSchema.parse({ ...profile, phone: "+51 999 111 222" }).phone).toBe("+51 999 111 222");
    expect(profileInputSchema.safeParse({ ...profile, phone: null }).success).toBe(true);
  });
  it.each(["abc", "------", "12", "1234567890123456"])("rejects invalid phone %s", phone => {
    expect(profileInputSchema.safeParse({ ...profile, phone }).success).toBe(false);
  });
  it("rejects privileged and unrelated fields", () => {
    expect(profileInputSchema.safeParse({ ...profile, roles: ["Administrador"], email: "someone@example.com" }).success).toBe(false);
  });
  it.each(["not-a-url", "http://res.cloudinary.com/x", "https://res.cloudinary.com.evil.com/x", "https://user@res.cloudinary.com/x"])("rejects invalid avatar %s without throwing", avatarUrl => {
    expect(profileInputSchema.safeParse({ ...profile, avatarUrl }).success).toBe(false);
  });
  it("accepts a secure Cloudinary avatar", () => {
    expect(profileInputSchema.safeParse({ ...profile, avatarUrl: "https://res.cloudinary.com/test/image/upload/v1/restaurant/users/abc/portrait.jpg" }).success).toBe(true);
  });
});

describe("password change", () => {
  it("accepts a valid different password", () => expect(passwordChangeSchema.safeParse(passwords).success).toBe(true));
  it.each(["short", "lowercase12345", "NoNumbersHere"])("rejects weak passwords", newPassword => {
    expect(passwordChangeSchema.safeParse({ ...passwords, newPassword, confirmPassword: newPassword }).success).toBe(false);
  });
  it("rejects mismatched confirmation, unchanged passwords, and privileged fields", () => {
    expect(passwordChangeSchema.safeParse({ ...passwords, confirmPassword: "DifferentPassword456" }).success).toBe(false);
    expect(passwordChangeSchema.safeParse({ ...passwords, newPassword: passwords.currentPassword, confirmPassword: passwords.currentPassword }).success).toBe(false);
    expect(passwordChangeSchema.safeParse({ ...passwords, userId: "another-user" }).success).toBe(false);
  });
});
