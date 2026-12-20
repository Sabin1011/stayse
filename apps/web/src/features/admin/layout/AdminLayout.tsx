import { Users, Building2, FileCheck2, LayoutDashboard } from "lucide-react";
import WorkspaceLayout from "../../../components/layout/WorkspaceLayout";

const navigation = [
  { label: "Overview", path: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Users", path: "/admin/users", icon: Users },
  { label: "Host applications", path: "/admin/host-applications", icon: FileCheck2 },
  { label: "Property reviews", path: "/admin/properties", icon: Building2 },
];

export default function AdminLayout() {
  return (
    <WorkspaceLayout
      title="Administration"
      homePath="/admin/dashboard"
      navigation={navigation}
    />
  );
}
