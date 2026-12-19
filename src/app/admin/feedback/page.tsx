import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { auth } from '@/auth';
import { AdminFeedbackDashboard } from '@/components/admin/AdminFeedbackDashboard';
import { isConfiguredAdminEmail } from '@/server/auth/session';

export const dynamic = 'force-dynamic';

export default async function AdminFeedbackPage() {
    const session = await auth();
    const email = session?.user?.email;

    if (!session?.user?.id || !isConfiguredAdminEmail(email)) {
        return (
            <main className="flex h-screen w-screen items-center justify-center bg-midnight p-6 text-cream">
                <div className="max-w-md space-y-4 border-2 border-red-400/60 bg-slate/80 p-6 shadow-xl">
                    <div className="flex items-center gap-2 text-red-300">
                        <ShieldAlert className="h-6 w-6" />
                        <h1 className="text-lg font-bold">Maintainer Access Required</h1>
                    </div>
                    <p className="text-sm leading-relaxed text-sand">
                        This triage console is restricted to authenticated maintainer accounts
                        listed in <code className="text-cream">TRACE_ADMIN_EMAILS</code>.
                    </p>
                    <div className="flex flex-wrap gap-3 pt-2">
                        <Link
                            href="/account"
                            className="border border-teal bg-teal/20 px-4 py-2 font-mono text-xs font-bold text-cream hover:bg-teal/35"
                        >
                            Account / Sign In
                        </Link>
                        <Link
                            href="/"
                            className="border border-cream/30 bg-midnight px-4 py-2 font-mono text-xs text-sand hover:text-cream"
                        >
                            Return to TRACE
                        </Link>
                    </div>
                </div>
            </main>
        );
    }

    return <AdminFeedbackDashboard adminEmail={email ?? 'maintainer'} />;
}
