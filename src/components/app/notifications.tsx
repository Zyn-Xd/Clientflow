"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/display";
import { toast } from "@/components/ui/toast";
import { markRead, saveNotificationPreferences } from "@/lib/actions/notifications";
import { NOTIFICATION_TYPES } from "@/lib/options";
import { cn } from "@/lib/utils";

export function MarkAllRead() {
  const [pending, start] = useTransition();
  return <Button variant="secondary" loading={pending} onClick={() => start(async () => { const r = await markRead(null); if (!r.ok) toast.error(r.error); })}><CheckCheck />Mark all as read</Button>;
}

export function NotificationItem({ id, title, body, link, read, time }: { id: string; title: string; body: string | null; link: string | null; read: boolean; time: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const set = (value: boolean) => start(async () => { const r = await markRead(id, value); if (!r.ok) toast.error(r.error); });
  return (
    <li className={cn("flex items-start gap-3 px-5 py-4", !read && "bg-brand-50/50", pending && "opacity-60")}>
      <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", read ? "bg-transparent" : "bg-brand-600")} />
      <button type="button" className="min-w-0 flex-1 text-left" onClick={() => { if (!read) set(true); if (link) router.push(link); }}>
        <span className={cn("block text-sm", !read && "font-medium")}>{title}{!read && <span className="sr-only"> (unread)</span>}</span>
        {body && <span className="mt-0.5 block text-sm text-gray-600">{body}</span>}
        <span className="mt-1 block text-[13px] text-muted">{time}</span>
      </button>
      <Button variant="ghost" size="sm" className="px-2" onClick={() => set(!read)}>{read ? "Mark unread" : "Mark read"}</Button>
    </li>
  );
}

export function NotificationPreferences({ muted: initial, email: initialEmail, emailReady }: { muted: string[]; email: boolean; emailReady: boolean }) {
  const [muted, setMuted] = useState(initial), [email, setEmail] = useState(initialEmail);
  const [pending, start] = useTransition();
  const row = "flex cursor-pointer items-start gap-3 py-3 first:pt-0 last:pb-0";
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await saveNotificationPreferences({ muted, email }); if (r.ok) toast.success("Preferences saved"); else toast.error(r.error); }); }}>
      <Card title="Tell me about" description="These apply to you, in this workspace only">
        <div className="divide-y divide-gray-100">
          {NOTIFICATION_TYPES.map((t) => (
            <label key={t.value} className={row}><input type="checkbox" className="mt-1 size-4 accent-brand-700" checked={!muted.includes(t.value)} onChange={(e) => setMuted(e.target.checked ? muted.filter((m) => m !== t.value) : [...muted, t.value])} /><span className="text-sm"><span className="font-medium">{t.label}</span><span className="block text-[13px] text-muted">{t.description}</span></span></label>
          ))}
        </div>
      </Card>
      <Card title="Email">
        <label className={row}><input type="checkbox" className="mt-1 size-4 accent-brand-700" checked={email} onChange={(e) => setEmail(e.target.checked)} /><span className="text-sm"><span className="font-medium">Also send these to my email</span><span className="block text-[13px] text-muted">{emailReady ? "One email for each new notification." : "Email is not set up on this installation yet, so nothing will be sent until it is."}</span></span></label>
      </Card>
      <Button type="submit" loading={pending}>Save preferences</Button>
    </form>
  );
}
