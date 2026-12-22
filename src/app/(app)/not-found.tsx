import { SearchX } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/display";

export default function NotFound() {
  return <div className="rounded-xl border border-line bg-white"><EmptyState icon={SearchX} title="We could not find that" action={<ButtonLink href="/dashboard" variant="secondary">Back to overview</ButtonLink>}>It may belong to another workspace, or your role does not include access to it.</EmptyState></div>;
}
