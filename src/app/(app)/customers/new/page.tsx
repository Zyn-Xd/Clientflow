import type { Metadata } from "next";
import { BackLink } from "@/components/app/back-link";
import { CustomerForm } from "@/components/app/customer-form";
import { PageHeader } from "@/components/ui/display";
import { requireContext } from "@/lib/auth";

export const metadata: Metadata = { title: "Add customer" };

export default async function NewCustomerPage() {
  await requireContext("customers.write");
  return <><PageHeader back={<BackLink href="/customers">Customers</BackLink>} title="Add customer" /><CustomerForm /></>;
}
