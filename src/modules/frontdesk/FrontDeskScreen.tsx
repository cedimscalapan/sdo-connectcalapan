import { Link } from "@tanstack/react-router";
import { MonitorSmartphone } from "lucide-react";

import { flags } from "@/lib/flags";
import { useApp } from "@/lib/store";
import { BigButton, PageHeader, RoleGate } from "@/modules/shared/ui";
import { VisitorList } from "@/modules/visits/VisitorList";

export function FrontDeskScreen() {
  const { t } = useApp();
  return (
    <RoleGate allow={["frontdesk"]}>
      <PageHeader
        title={t("Front Desk")}
        subtitle={t("One scan or tap at the entrance. Service complete needs your tap.")}
        back={false}
      />
      {flags.kioskMode && (
        <BigButton asChild variant="outline" className="mb-4">
          <Link to="/survey" search={{ kiosk: true }}>
            <MonitorSmartphone aria-hidden /> {t("Open survey kiosk")}
          </Link>
        </BigButton>
      )}
      <VisitorList officeId={null} canWalkIn />
    </RoleGate>
  );
}
