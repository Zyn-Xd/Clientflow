/** Guidance shown while someone chooses a password. The enforced rules live in the validation schemas. */

export type PasswordStrength = { score: 1 | 2 | 3 | 4; label: "Weak" | "Fair" | "Good" | "Strong"; tip: string };

const LABELS = ["Weak", "Fair", "Good", "Strong"] as const;
const COMMON = ["password", "passcode", "qwerty", "qwertyuiop", "asdfghjkl", "letmein", "welcome", "admin", "administrator", "iloveyou", "monkey", "dragon", "football", "sunshine", "princess", "abc", "login", "secret", "changeme", "clientflow", "nigeria", "lagos", "jesus", "blessing"];
const LOOKALIKES: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s", "!": "i" };

const lettersOnly = (value: string) => value.replace(/[^a-z]/g, "");

/** True for a well-known password, including forms such as "P@ssw0rd123!". */
function isCommon(lower: string) {
  const trimmed = lower.replace(/[^a-z]+$/, "");
  const swapped = lettersOnly([...trimmed].map((c) => LOOKALIKES[c] ?? c).join(""));
  return COMMON.includes(lettersOnly(lower)) || COMMON.includes(swapped);
}

/** Counts characters that do not simply repeat or step on from the one before, so "aaaa" and "1234" count once. */
const variedLength = (value: string) =>
  [...value].filter((c, i, all) => i === 0 || Math.abs(c.charCodeAt(0) - all[i - 1].charCodeAt(0)) > 1).length;

/** `personal` holds details such as the name and email, which are easy for others to guess. */
export function passwordStrength(password: string, personal: string[] = []): PasswordStrength {
  const result = (score: PasswordStrength["score"], tip: string): PasswordStrength => ({ score, label: LABELS[score - 1], tip });
  const lower = password.toLowerCase();

  if (password.length < 8) return result(1, "Use at least 8 characters.");
  if (isCommon(lower)) return result(1, "This is a common password. Try a few unrelated words.");
  const details = personal.flatMap((p) => p.toLowerCase().split(/[^\p{L}\p{N}]+/u)).filter((p) => p.length >= 4);
  if (details.some((p) => lower.includes(p))) return result(1, "Leave out your name and email.");
  if (variedLength(lower) < 6 || new Set(lower).size < 5) return result(1, "Avoid repeats and sequences like 1234.");

  const kinds = [/\p{Ll}/u, /\p{Lu}/u, /\p{N}/u, /[^\p{L}\p{N}]/u].filter((kind) => kind.test(password)).length;
  const points = [password.length >= 12, password.length >= 16, password.length >= 20, kinds >= 3].filter(Boolean).length;
  const score = Math.min(4, 1 + points) as PasswordStrength["score"];
  if (score === 4) return result(4, "Hard to guess.");
  return result(score, password.length < 12 ? "Make it longer, 12 characters or more." : "Add another word to make it stronger.");
}
