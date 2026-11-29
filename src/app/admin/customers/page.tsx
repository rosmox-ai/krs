import { Plus } from "lucide-react";

import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page";
import { requireManager } from "@/lib/auth/session";
import { todayIso } from "@/lib/dates";
import { CustomersList } from "@/modules/customers/components/customers-list";
import { listCustomerSummaries } from "@/modules/customers/queries";

export const metadata = { title: "Customers" };

export default async function CustomersPage() {
  await requireManager();
  const customers = await listCustomerSummaries(todayIso());

  return (
    <>
      <PageHeader
        title="Customers"
        description="Customer accounts, their delivery locations and ordering logins."
        actions={
          <ButtonLink href="/admin/customers/new">
            <Plus /> Add customer
          </ButtonLink>
        }
      />
      <CustomersList customers={customers} />
    </>
  );
}
