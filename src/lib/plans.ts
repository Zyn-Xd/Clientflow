/** One source for the pricing page and billing settings. Prices are proposals to test with customers, not charges. */
export const PLANS = [
  { name: "Free", price: "₦0", period: "during early access", audience: "Everything in ClientFlow today", available: true,
    features: ["Unlimited customers and invoices", "Payments, expenses and reports", "Team members and roles", "PDF invoices and CSV exports"] },
  { name: "Starter", price: "₦5,000", period: "a month, proposed", audience: "For people working alone", available: false,
    features: ["One workspace, one user", "Unlimited customers and invoices", "Online invoice payments", "Email support"] },
  { name: "Business", price: "₦15,000", period: "a month, proposed", audience: "For small teams", available: false,
    features: ["Everything in Starter", "Up to 10 team members", "Roles and activity history", "Priority support"] },
] as const;
