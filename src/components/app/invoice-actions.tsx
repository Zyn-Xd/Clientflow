"use client";
import { useState, useTransition } from "react";
import { Ban, Check, Download, Ellipsis, Link2, Mail, MessageCircle, Printer, Send } from "lucide-react";
import { Button, buttonClass } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/dialog";
import { Menu, menuItem } from "@/components/ui/menu";
import { toast } from "@/components/ui/toast";
import { cancelInvoice, emailInvoice, markInvoiceSent } from "@/lib/actions/invoices";

type Props = { id: string; number: string; status: string; shareUrl: string; shareText: string; recipient?: string; emailReady: boolean; canWrite: boolean; canCancel: boolean };

export function InvoiceActions({ id, number, status, shareUrl, shareText, recipient, emailReady, canWrite, canCancel }: Props) {
  const [pending, start] = useTransition();
  const [copied, setCopied] = useState(false);
  const shareable = status !== "draft" && status !== "cancelled";
  const canEmail = canWrite && emailReady && !!recipient && status !== "cancelled";
  const run = (action: () => ReturnType<typeof emailInvoice>, message: string) => start(async () => { const r = await action(); if (r.ok) toast.success(message); else toast.error(r.error); });
  async function copy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success("Link copied. Anyone with it can view this invoice.");
    } catch {
      window.prompt("Copy this link", shareUrl);
    }
  }
  return (
    <>
      <a href={`/invoices/${id}/pdf`} download className={buttonClass({ variant: "secondary" })}><Download aria-hidden />PDF</a>
      {shareable && <Button variant="secondary" onClick={copy}>{copied ? <Check /> : <Link2 />}Copy link</Button>}
      {status === "draft" && canWrite && (canEmail
        ? <ConfirmButton variant="primary" danger={false} trigger={<><Mail />Email invoice</>} title={`Email ${number}?`} description={<>It will go to <strong className="font-medium text-ink">{recipient}</strong> with the PDF attached, and be marked as sent.</>} confirmLabel="Send email" action={() => emailInvoice(id)} onSuccess={() => toast.success(`Invoice sent to ${recipient}`)} />
        : <Button loading={pending} onClick={() => run(() => markInvoiceSent(id), "Marked as sent. You can now share the link.")}><Send />Mark as sent</Button>)}
      <Menu label="More actions" className={buttonClass({ variant: "secondary", size: "icon" }, "px-0")} trigger={<Ellipsis aria-hidden />}>
        <button type="button" className={menuItem} onClick={() => window.print()}><Printer aria-hidden />Print</button>
        {shareable && <a className={menuItem} target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`}><MessageCircle aria-hidden />Share on WhatsApp</a>}
        {canEmail && status !== "draft" && <button type="button" className={menuItem} onClick={() => run(() => emailInvoice(id), `Invoice sent to ${recipient}`)}><Mail aria-hidden />Email again</button>}
        {status === "draft" && canEmail && <button type="button" className={menuItem} onClick={() => run(() => markInvoiceSent(id), "Marked as sent")}><Send aria-hidden />Mark as sent without emailing</button>}
      </Menu>
      {canCancel && ["draft", "sent", "overdue"].includes(status) && (
        <ConfirmButton size="icon" variant="ghost" aria-label="Cancel invoice" trigger={<Ban />} title={`Cancel ${number}?`} description="It will stop counting as outstanding and can no longer be paid or edited. The record is kept. This cannot be undone." confirmLabel="Cancel invoice" action={() => cancelInvoice(id)} onSuccess={() => toast.success("Invoice cancelled")} />
      )}
    </>
  );
}
