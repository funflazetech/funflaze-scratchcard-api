import { Plus } from "lucide-react";
import { ButtonLink, PageHeader } from "@/components/ui";
import { RetailersTable } from "./retailers-table";

export default function RetailersPage() {
  return (
    <>
      <PageHeader
        title="Retailers"
        subtitle="100 shops across Indore, Bhopal and Jabalpur. Registered from August through 15 November 2026."
        action={
          <ButtonLink href="/admin/retailers/new">
            <Plus size={16} /> Register retailer
          </ButtonLink>
        }
      />
      <RetailersTable />
    </>
  );
}
