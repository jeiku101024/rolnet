import { ActionError } from "@/lib/actions/errors";
import { demoMode } from "@/lib/demo/mode";

/** Feature 026 (R2): writes never run in demo mode, so a mis-set flag cannot touch real data. */
export function refuseInDemo(message = "Demo mode doesn't save changes. Sign in to the live app to make changes.") {
  if (demoMode) throw new ActionError("DEMO_MODE", message);
}
