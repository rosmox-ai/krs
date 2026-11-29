import { Hammer } from "lucide-react";

import { EmptyState, PageHeader } from "@/components/ui/page";

/** Placeholder for screens planned in a later build phase. */
export function ComingSoon({
  title,
  description,
  phase,
  points,
}: {
  title: string;
  description?: string;
  phase: number;
  points: string[];
}) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <EmptyState
        icon={Hammer}
        title={`Coming in phase ${phase}`}
        description={
          <ul className="mt-2 space-y-1 text-left">
            {points.map((p) => (
              <li key={p}>• {p}</li>
            ))}
          </ul>
        }
      />
    </>
  );
}
