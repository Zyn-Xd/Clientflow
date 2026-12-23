import { z } from "zod";
import { CURRENCIES, parseMoney } from "@/lib/money";
import { isDate } from "@/lib/dates";
import { COUNTRIES, isTimezone, PAYMENT_METHODS } from "@/lib/options";

/** Shared by the forms (instant feedback) and the server actions (enforcement). */

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters`);
const required = (label: string, max: number) => text(max).min(1, `${label} is required`);
const optionalEmail = z.union([z.literal(""), z.email("Enter a valid email address").max(254)]);
const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address").max(254));
const optionalPhone = text(40).regex(/^[+\d\s().-]*$/, "Use digits, spaces and + only");
const date = z.string().refine(isDate, "Choose a valid date");
const password = z.string().min(8, "Use at least 8 characters").max(72, "Use 72 characters or fewer");
const currency = z.enum(CURRENCIES.map((c) => c.code) as [string, ...string[]], "Choose a currency");
// Precision depends on the currency, so exact parsing happens again in the action.
const money = z.string().trim().refine((v) => (parseMoney(v, "NGN") ?? 0) > 0, "Enter an amount greater than zero, e.g. 1500.50");
const moneyOrZero = z.string().trim().refine((v) => parseMoney(v, "NGN") !== null, "Enter a valid amount, e.g. 1500.50");
const percent = z.string().trim().regex(/^\d{1,3}(\.\d{1,2})?$/, "Enter a percentage, e.g. 7.5").refine((v) => Number(v) <= 100, "Cannot be more than 100%");

export const signInSchema = z.object({ email, password: z.string().min(1, "Enter your password") });
export const signUpSchema = z.object({
  fullName: required("Full name", 120),
  email,
  password,
  acceptTerms: z.boolean("Agree to the Terms and Privacy Policy to continue").refine((v) => v, "Agree to the Terms and Privacy Policy to continue"),
});
export const emailSchema = z.object({ email });
export const newPasswordSchema = z
  .object({ password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The passwords do not match" });
export const changePasswordSchema = z
  .object({ current: z.string().min(1, "Enter your current password"), password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The passwords do not match" });

export const workspaceSchema = z.object({
  name: required("Business name", 120),
  businessType: required("Business category", 80),
  email: optionalEmail,
  phone: optionalPhone,
  country: z.enum(COUNTRIES.map((c) => c.code) as [string, ...string[]], "Choose a country"),
  currency,
  timezone: z.string().refine(isTimezone, "Choose a timezone"),
});
export const onboardingSchema = workspaceSchema.extend({ fullName: required("Full name", 120) });
export const businessSettingsSchema = workspaceSchema.extend({ address: text(500) });

export const customerSchema = z.object({
  name: required("Name", 120),
  email: optionalEmail,
  phone: optionalPhone,
  company: text(120),
  address: text(500),
  notes: text(4000),
  tags: text(300).refine((v) => v.split(",").filter((t) => t.trim()).length <= 12, "Use 12 tags or fewer"),
});

export const invoiceSchema = z
  .object({
    customerId: z.uuid("Choose a customer"),
    issueDate: date,
    dueDate: date,
    discountType: z.enum(["none", "percent", "fixed"]),
    discountValue: z.string().trim(),
    taxRate: percent,
    notes: text(2000),
    paymentInstructions: text(2000),
    items: z
      .array(z.object({
        description: required("Description", 500),
        quantity: z.string().trim().regex(/^\d{1,9}(\.\d{1,3})?$/, "Enter a number").refine((v) => Number(v) > 0, "Must be more than 0"),
        unitPrice: moneyOrZero,
      }))
      .min(1, "Add at least one item")
      .max(100, "Use 100 items or fewer"),
  })
  .refine((v) => v.dueDate >= v.issueDate, { path: ["dueDate"], message: "Due date cannot be before the issue date" })
  .superRefine((v, ctx) => {
    if (v.discountType === "none") return;
    const result = (v.discountType === "percent" ? percent : moneyOrZero).safeParse(v.discountValue);
    if (!result.success) ctx.addIssue({ code: "custom", path: ["discountValue"], message: result.error.issues[0].message });
  });

export const paymentSchema = z.object({
  invoiceId: z.union([z.literal(""), z.uuid()]),
  customerId: z.union([z.literal(""), z.uuid()]),
  amount: money,
  method: z.enum(PAYMENT_METHODS.map((m) => m.value) as [string, ...string[]], "Choose a method"),
  reference: text(120),
  paidOn: date,
  notes: text(1000),
  idempotencyKey: z.uuid(),
});

export const expenseSchema = z.object({
  title: required("Title", 160),
  description: text(2000),
  amount: money,
  categoryId: z.uuid("Choose a category"),
  method: z.enum(PAYMENT_METHODS.map((m) => m.value) as [string, ...string[]], "Choose a method"),
  spentOn: date,
});
export const categorySchema = z.object({ name: required("Name", 60) });

export const inviteSchema = z.object({ email, role: z.enum(["admin", "manager", "staff"], "Choose a role") });

export const invoiceSettingsSchema = z.object({
  invoicePrefix: z.string().trim().regex(/^[A-Za-z0-9/_-]{0,12}$/, "Up to 12 letters, numbers, / _ or -"),
  nextInvoiceNumber: z.string().trim().regex(/^[1-9]\d{0,7}$/, "Enter a whole number from 1"),
  defaultDueDays: z.string().trim().regex(/^\d{1,3}$/, "Enter a number of days").refine((v) => Number(v) <= 365, "365 days at most"),
  defaultTaxRate: percent,
  defaultPaymentInstructions: text(2000),
  invoiceFooter: text(500),
});

export const contactSchema = z.object({
  name: required("Name", 120),
  email,
  message: text(4000).min(10, "Tell us a little more (at least 10 characters)"),
  website: z.string().max(200), // honeypot: people never see or fill this in
});

export type InvoiceInput = z.input<typeof invoiceSchema>;
