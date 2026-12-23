import { describe, expect, it } from "vitest";
import { passwordStrength } from "@/lib/password-strength";
import { signUpSchema } from "@/lib/validations";

describe("password strength", () => {
  const label = (password: string, personal?: string[]) => passwordStrength(password, personal).label;
  it("rates short, common and patterned passwords as weak", () => {
    for (const p of ["Ab1!", "password123", "P@ssw0rd123!", "Qwerty2026!", "12345678", "aaaaaaaaaaaaaaaa", "abababababab"]) expect(label(p), p).toBe("Weak");
  });
  it("rises with length and variety", () => {
    expect(label("tmvkqzhx")).toBe("Weak");
    expect(label("Tmvk7zhx")).toBe("Fair");
    expect(label("Tmvk7zhxR2pw")).toBe("Good");
    expect(label("Tmvk7zhxR2pw!dqa")).toBe("Strong");
    expect(label("copper lantern bicycle")).toBe("Strong");
  });
  it("rejects personal details, but ignores very short ones", () => {
    expect(label("Adaeze-Tmvk7zhx", ["Adaeze Obi", ""])).toBe("Weak");
    expect(label("Tmvk7zhxR2obi", ["Adaeze Obi"])).toBe("Good");
  });
});

describe("sign-up agreement", () => {
  const input = { fullName: "Ada Obi", email: "ada@example.com", password: "Tmvk7zhx" };
  it("is required", () => {
    expect(signUpSchema.safeParse({ ...input, acceptTerms: true }).success).toBe(true);
    for (const v of [{ ...input, acceptTerms: false }, input]) {
      const r = signUpSchema.safeParse(v);
      expect(r.error?.issues.map((i) => i.path[0])).toEqual(["acceptTerms"]);
    }
  });
});
