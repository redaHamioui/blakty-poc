/**
 * Admin Carte Grise / KYC Verification section wrapper.
 */
import type { AdminRole } from "../../../types/adminPlatform";
import { AdminVehicleDocumentsPanel } from "../AdminVehicleDocumentsPanel";

interface KycSectionProps {
  token: string;
  role: AdminRole;
  onNotify: (msg: string) => void;
  onMutated: () => void;
}

export function KycSection({ token, role, onNotify, onMutated }: KycSectionProps) {
  return (
    <AdminVehicleDocumentsPanel
      token={token}
      role={role}
      onNotify={onNotify}
      onMutated={onMutated}
    />
  );
}
