import AdminSessionGuard from "./AdminSessionGuard";
import AdminWorkspaceShell from "@/components/AdminWorkspaceShell";
export const dynamic="force-dynamic";
export const revalidate=0;
export default function AdminLayout({children}:{children:React.ReactNode}){return <AdminSessionGuard><AdminWorkspaceShell>{children}</AdminWorkspaceShell></AdminSessionGuard>}
