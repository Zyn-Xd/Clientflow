import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/app/back-link";
import { CustomerForm } from "@/components/app/customer-form";
import { PageHeader } from "@/components/ui/display";
import { requireContext } from "@/lib/auth";
import { isUuid } from "@/lib/utils";

export const metadata: Metadata = { title: "Edit customer" };

export default async function EditCustomerPage({ params }: PageProps<"/customers/[id]/edit">) {
  const { id } = await params;
  const { supabase, workspace } = await requireContext("customers.write");
  if (!isUuid(id)) notFound();
  const { data: c } = await supabase.from("customers").select("*").eq("id", id).eq("workspace_id", workspace.id).maybeSingle();
  if (!c) notFound();
  return (
    <>
      <PageHeader back={<BackLink href={`/customers/${id}`}>{c.name}</BackLink>} title="Edit customer" />
      <CustomerForm id={id} values={{ name: c.name, email: c.email ?? "", phone: c.phone ?? "", company: c.company ?? "", address: c.address ?? "", notes: c.notes ?? "", tags: c.tags.join(", ") }} />
    </>
  );
}
