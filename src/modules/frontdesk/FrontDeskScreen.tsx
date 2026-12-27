import { useApp } from "@/lib/store";
import { PageHeader, RoleGate } from "@/modules/shared/ui";
import { VisitorList } from "@/modules/visits/VisitorList";

export function FrontDeskScreen() {
  const { t } = useApp();
  return (
    <RoleGate allow={["frontdesk"]}>
      <PageHeader
        title={t("Front Desk")}
        subtitle={t("Check in visitors and manage appointment requests.")}
        back={false}
      />
      <VisitorList officeId={null} canWalkIn />
    </RoleGate>
  );
}
