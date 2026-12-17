import { Building2, CalendarCheck, FileCheck2, LayoutDashboard, Plus, Users } from "lucide-react";
import WorkspaceLayout from "../../../components/layout/WorkspaceLayout";

const navigation = [
  { label: "Overview", path: "/host/dashboard", icon: LayoutDashboard },
  { label: "Properties", path: "/host/properties", icon: Building2 },
  { label: "Bookings", path: "/host/bookings", icon: CalendarCheck },
  { label: "Customers", path: "/host/customers", icon: Users },
  { label: "Verification", path: "/host/application", icon: FileCheck2 },
];

export default function HostLayout() {
  return (
    <WorkspaceLayout
      title="Hosting"
      homePath="/host/dashboard"
      navigation={navigation}
      primaryAction={{ label: "Add property", path: "/host/properties/new", icon: <Plus size={17} /> }}
      footerLink={{ label: "Switch to guest", path: "/" }}
    />
  );
}
