import { Suspense, type ReactNode } from "react";
import { GroupGuard } from "@/components/navigation/group-guard";

// Feature 026 (R11, F15): every page in this group also gets a session check here. Each page still
// keeps its own guard, because layouts do not re-run when you move between pages of the group.
export default function GroupLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={null}><GroupGuard /></Suspense>
      {children}
    </>
  );
}
