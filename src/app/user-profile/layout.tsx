import Sidebar from "@/components/Sidebar";
import "../globals.css";
import ProtectedRoute from '@/components/ProtectedRoute';

export default function UserProfileLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <ProtectedRoute>
            <div className="flex min-h-screen">
                <Sidebar />
                <main className="min-w-0 flex-1 ml-0 bg-slate-50 p-3 pt-16 sm:p-6 sm:pt-16 lg:ml-64 lg:pt-0">{children}</main>
            </div>
        </ProtectedRoute>
    );
}
