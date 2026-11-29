import { PageHeader } from "@/components/ui/page";
import { requireRole } from "@/lib/auth/session";
import { ResetDemoCard, SettingsForm } from "@/modules/business/components/settings-form";
import { businessRepository } from "@/modules/business/repository";
import { getNextInvoiceNumber } from "@/modules/business/service";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireRole("owner");
  const [business, { fy, next }] = await Promise.all([businessRepository.get(), getNextInvoiceNumber()]);
  const demo = process.env.DEMO_MODE !== "false";

  return (
    <>
      <PageHeader title="Settings" description="Your business details, invoice numbering and reminders." />
      <div className="max-w-3xl space-y-5">
        <SettingsForm business={business} nextInvoiceNumber={next} financialYear={fy} />
        {demo ? <ResetDemoCard /> : null}
      </div>
    </>
  );
}
