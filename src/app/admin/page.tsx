import { redirect } from 'next/navigation';
import { getAdminCredentials, getAdminSession } from '@/lib/admin-auth';
import { listAllPagesSeoAdmin, listBlogPostsAdmin } from '@/lib/admin-repo';
import { isDatabaseConfigured } from '@/lib/db';
import { isMailerConfigured } from '@/lib/mailer';
import { getGlobalScripts } from '@/lib/settings-repo';
import { AdminDashboard } from '@/components/AdminDashboard';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect('/admin/login/');
  }

  const { usingDefaultPassword } = getAdminCredentials();
  const [posts, pages, scripts] = await Promise.all([
    listBlogPostsAdmin(),
    listAllPagesSeoAdmin(),
    getGlobalScripts()
  ]);

  return (
    <AdminDashboard
      username={session.username}
      usingDefaultPassword={usingDefaultPassword}
      dbConfigured={isDatabaseConfigured()}
      mailerConfigured={isMailerConfigured()}
      initialPosts={posts}
      initialPages={pages}
      initialScripts={scripts}
    />
  );
}
