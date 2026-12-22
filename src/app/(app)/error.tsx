"use client";
import { useEffect } from "react";
import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/display";

export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div role="alert" className="rounded-xl border border-line bg-white">
      <EmptyState icon={CircleAlert} title="This page could not be loaded" action={<Button onClick={() => retry()}>Try again</Button>}>Nothing was lost. It is usually a brief connection problem.</EmptyState>
    </div>
  );
}
