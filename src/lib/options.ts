import type { InvoiceStatus, PaymentMethod } from "@/types/domain";

/** "online" is absent on purpose: only a verified provider transaction may use it. */
export const PAYMENT_METHODS = [
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "pos", label: "POS" },
  { value: "mobile_money", label: "Mobile money" },
  { value: "cheque", label: "Cheque" },
  { value: "other", label: "Other" },
] as const satisfies { value: PaymentMethod; label: string }[];

export const methodLabel = (method: string) => (method === "online" ? "Online" : (PAYMENT_METHODS.find((m) => m.value === method)?.label ?? method));

export const INVOICE_STATUSES: { value: InvoiceStatus; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Sent" },
  { value: "partially_paid", label: "Partially paid" },
  { value: "paid", label: "Paid" },
  { value: "overdue", label: "Overdue" },
  { value: "cancelled", label: "Cancelled" },
];
export const statusLabel = (status: string) => INVOICE_STATUSES.find((s) => s.value === status)?.label ?? status;

export const BUSINESS_TYPES = ["Creative agency", "Software agency", "Consulting", "Freelance services", "Retail", "Events", "Fashion and beauty", "Food and hospitality", "Logistics", "Education", "Health", "Construction", "Other"];

export const COUNTRIES = [
  { code: "NG", name: "Nigeria", currency: "NGN", timezone: "Africa/Lagos" },
  { code: "GH", name: "Ghana", currency: "GHS", timezone: "Africa/Accra" },
  { code: "KE", name: "Kenya", currency: "KES", timezone: "Africa/Nairobi" },
  { code: "ZA", name: "South Africa", currency: "ZAR", timezone: "Africa/Johannesburg" },
  { code: "RW", name: "Rwanda", currency: "RWF", timezone: "Africa/Kigali" },
  { code: "UG", name: "Uganda", currency: "UGX", timezone: "Africa/Kampala" },
  { code: "SN", name: "Senegal", currency: "XOF", timezone: "Africa/Dakar" },
  { code: "CI", name: "Côte d’Ivoire", currency: "XOF", timezone: "Africa/Abidjan" },
  { code: "BJ", name: "Benin", currency: "XOF", timezone: "Africa/Porto-Novo" },
  { code: "CM", name: "Cameroon", currency: "XAF", timezone: "Africa/Douala" },
  { code: "GB", name: "United Kingdom", currency: "GBP", timezone: "Europe/London" },
  { code: "IE", name: "Ireland", currency: "EUR", timezone: "Europe/Dublin" },
  { code: "DE", name: "Germany", currency: "EUR", timezone: "Europe/Berlin" },
  { code: "FR", name: "France", currency: "EUR", timezone: "Europe/Paris" },
  { code: "US", name: "United States", currency: "USD", timezone: "America/New_York" },
  { code: "CA", name: "Canada", currency: "USD", timezone: "America/Toronto" },
];

export const TIMEZONES = [
  ...new Set(["UTC", ...COUNTRIES.map((c) => c.timezone), "America/Chicago", "America/Denver", "America/Los_Angeles", "Asia/Dubai", "Asia/Kolkata", "Asia/Singapore", "Australia/Sydney", "Africa/Cairo"]),
].sort();
export const isTimezone = (value: string) => TIMEZONES.includes(value);

export const NOTIFICATION_TYPES = [
  { value: "invoice_paid", label: "Invoice paid", description: "An invoice has been paid in full." },
  { value: "payment_recorded", label: "Payment recorded", description: "A sale or part payment was recorded." },
  { value: "invoice_due", label: "Invoice due or overdue", description: "Three days before the due date, and once it has passed." },
  { value: "team", label: "Team", description: "Someone accepted an invitation." },
  { value: "activity", label: "Important activity", description: "Cancelled invoices, voided payments, role and ownership changes." },
] as const;
