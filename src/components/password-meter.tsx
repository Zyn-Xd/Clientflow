import { passwordStrength } from "@/lib/password-strength";
import { cn } from "@/lib/utils";

const tones = {
  1: { bar: "bg-red-500", text: "text-red-700" },
  2: { bar: "bg-amber-500", text: "text-amber-800" },
  3: { bar: "bg-brand-500", text: "text-brand-700" },
  4: { bar: "bg-brand-700", text: "text-brand-800" },
};

/** Four bars plus words, so the rating never depends on colour alone. */
export function PasswordMeter({ password, personal }: { password: string; personal?: string[] }) {
  const strength = password ? passwordStrength(password, personal) : null;
  return (
    <div className="mt-2">
      <div className="grid grid-cols-4 gap-1" aria-hidden>
        {[1, 2, 3, 4].map((n) => <span key={n} className={cn("h-1 rounded-full transition-colors", strength && n <= strength.score ? tones[strength.score].bar : "bg-gray-200")} />)}
      </div>
      <p role="status" className="mt-1.5 text-[13px] text-muted">
        {strength ? <><span className="sr-only">Password strength: </span><span className={cn("font-medium", tones[strength.score].text)}>{strength.label}.</span> {strength.tip}</> : "Use at least 8 characters."}
      </p>
    </div>
  );
}
