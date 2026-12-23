"use client";
import { useState } from "react";
import * as m from "framer-motion/m";
import { Check, Lock } from "lucide-react";
import { ROLE_INFO, ROLES, roleCan, type Permission, type Role } from "@/lib/permissions";
import { cn } from "@/lib/utils";

const ABILITIES: [Permission, string][] = [
  ["customers.write", "Add and edit customers"],
  ["invoices.write", "Prepare invoices"],
  ["payments.write", "Record payments"],
  ["expenses.view", "See expenses"],
  ["reports.view", "See profit and reports"],
  ["team.manage", "Invite team members"],
  ["settings.manage", "Change settings"],
  ["workspace.own", "Transfer ownership"],
];

/** Reads the app's own permission table, so the page cannot promise something the product does not do. */
export function RolePicker() {
  const [role, setRole] = useState<Role>("staff");
  return (
    <div>
      <fieldset>
        <legend className="sr-only">Choose a role</legend>
        <div className="grid grid-cols-4 gap-1 rounded-xl bg-white/10 p-1">
          {ROLES.toReversed().map((r) => (
            <label key={r} className="cursor-pointer rounded-lg px-1 py-2.5 text-center text-sm sm:px-3 sm:text-base font-medium text-white transition-colors hover:bg-white/10 has-checked:bg-white has-checked:text-brand-800 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-white">
              <input type="radio" name="demo-role" value={r} checked={role === r} onChange={() => setRole(r)} className="sr-only" />{ROLE_INFO[r].label}
            </label>
          ))}
        </div>
      </fieldset>
      <p aria-live="polite" className="mt-5 min-h-12 text-base text-brand-100">{ROLE_INFO[role].description}</p>
      <ul className="mt-4 grid gap-x-8 sm:grid-cols-2">
        {ABILITIES.map(([permission, label]) => {
          const allowed = roleCan(role, permission);
          return (
            <li key={permission} className={cn("flex items-center gap-3 border-t border-white/15 py-3 sm:py-3.5 text-base transition-colors duration-300", allowed ? "text-white" : "text-white/60")}>
              <m.span key={String(allowed)} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 18 }} className={cn("grid size-6 shrink-0 place-items-center rounded-full", allowed ? "bg-brand-500 text-brand-950" : "bg-white/10")}>
                {allowed ? <Check aria-hidden className="size-3.5" strokeWidth={3} /> : <Lock aria-hidden className="size-3" />}
              </m.span>
              {label}<span className="sr-only">{allowed ? ": allowed" : ": not allowed"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
