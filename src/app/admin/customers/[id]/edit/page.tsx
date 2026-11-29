import { notFound } from "next/navigation";

import { BackLink, PageHeader } from "@/components/ui/page";
import { requireManager } from "@/lib/auth/session";
import { CustomerForm } from "@/modules/customers/components/customer-form";
import { customerRepository } from "@/modules/customers/repository";

export const metadata = { title: "Edit customer" };

export default async function EditCustomerPage({ params }: PageProps<"/admin/customers/[id]/edit">) {
  await requireManager();
  const { id } = await params;
  const customer = await customerRepository.findById(id);
  if (!customer) notFound();

  return (
    <>
      <BackLink href={`/admin/customers/${id}`}>{customer.name}</BackLink>
      <PageHeader title="Edit customer" />
      <CustomerForm customer={customer} />
    </>
  );
}
