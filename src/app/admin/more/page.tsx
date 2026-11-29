import { PageHeader } from "@/components/ui/page";

import { AdminMoreLinks } from "../_components/admin-nav";

export const metadata = { title: "More" };

export default function MorePage() {
  return (
    <>
      <PageHeader title="More" />
      <AdminMoreLinks />
    </>
  );
}
