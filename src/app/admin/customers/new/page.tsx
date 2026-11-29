import { BackLink, PageHeader } from "@/components/ui/page";
import { requireManager } from "@/lib/auth/session";
import { CustomerForm } from "@/modules/customers/components/customer-form";

export const metadata = { title: "Add customer" };

export default async function NewCustomerPage() {
  await requireManager();
  return (
    <>
      <BackLink href="/admin/customers">Customers</BackLink>
      <PageHeader title="Add customer" />
      <CustomerForm />
    </>
  );
}
