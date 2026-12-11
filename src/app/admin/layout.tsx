import AdminSessionGuard from "./AdminSessionGuard";
export const dynamic="force-dynamic";
export const revalidate=0;
export default function AdminLayout({children}:{children:React.ReactNode}){return <AdminSessionGuard>{children}</AdminSessionGuard>}