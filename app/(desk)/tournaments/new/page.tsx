"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useHost } from "@/components/shell";
import { OrganizerTournamentForm } from "@/components/tournament-form";
import { Empty } from "@/components/ui";
import { PageHeader } from "@/components/page-header";
import { hostApi } from "@/lib/api";
import { emptyHostForm } from "@/lib/setup";

export default function NewTournament() {
  const router = useRouter();
  const { me, can } = useHost();
  const [initial] = useState(emptyHostForm);
  if (!can("run")) return <Empty>Your role cannot create tournaments.</Empty>;
  if (me.organizer.status !== "verified") return <Empty>Hash has to verify you before you can create a tournament.</Empty>;
  return (
    <>
      <PageHeader title="New tournament" />
      <OrganizerTournamentForm initial={initial} status="new" onCancel={() => router.push("/")}
        onSave={async (payload) => {
          const { id } = await hostApi<{ id: string }>("/tournaments", "POST", payload);
          toast.success(payload.status === "published" ? "Entries are open" : "Draft saved");
          router.push(`/tournaments/${id}${payload.status === "published" ? "?tab=updates" : ""}`);
        }} />
    </>
  );
}
