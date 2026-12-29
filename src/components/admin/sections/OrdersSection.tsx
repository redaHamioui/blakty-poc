/**
 * Admin Order Operations section wrapper.
 */
import type { AdminRole } from "../../../types/adminPlatform";
import { AdminOrderOpsPanel } from "../AdminOrderOpsPanel";

interface OrdersSectionProps {
  token: string;
  role: AdminRole;
  onNotify: (msg: string) => void;
  onOrderMutated: () => void;
}

export function OrdersSection({ token, role, onNotify, onOrderMutated }: OrdersSectionProps) {
  return (
    <AdminOrderOpsPanel
      token={token}
      role={role}
      onNotify={onNotify}
      onOrderMutated={onOrderMutated}
    />
  );
}
