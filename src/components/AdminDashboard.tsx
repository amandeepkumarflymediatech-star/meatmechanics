'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import type { BlogCard } from '@/lib/site-data';
import type { GlobalScriptsSettings } from '@/lib/settings-repo';
import { showConfirmDelete, showErrorAlert, showSuccessToast } from '@/lib/swal';
import { AdminPagination } from '@/components/AdminPagination';

const BlogRichEditor = dynamic(() => import('@/components/admin/BlogRichEditor'), {
  ssr: false,
  loading: () => (
    <div style={{ padding: '2rem', background: '#091212', borderRadius: '0.75rem', border: '1px solid rgba(255,255,255,0.14)', color: '#9eb3b3' }}>
      Loading rich editor...
    </div>
  )
});

interface PageSeoListItem {
  path: string;
  fileKey: string;
  experience: string;
  title: string;
  description: string;
  robots: string;
  canonical: string;
  lastmod: string;
  isBlogPost: boolean;
}

interface SubmissionRow {
  id: number;
  category: string;
  page_path: string;
  full_name: string;
  email: string;
  phone: string | null;
  booking_date: string | null;
  booking_time: string | null;
  event_date: string | null;
  event_time: string | null;
  guests: string | null;
  offer_code: string | null;
  order_total: string | null;
  message: string | null;
  email_sent: number;
  email_error: string | null;
  created_at: string;
}

interface AdminDashboardProps {
  username: string;
  usingDefaultPassword: boolean;
  dbConfigured: boolean;
  mailerConfigured: boolean;
  initialPosts: BlogCard[];
  initialPages: PageSeoListItem[];
  initialScripts: GlobalScriptsSettings;
}

type AdminSection = 'overview' | 'blogs' | 'pages' | 'seo' | 'scripts' | 'submissions';

const EMPTY_BLOG_FORM = {
  slug: '',
  title: '',
  category: 'Journal',
  dateLabel: '',
  readTime: '4 min read',
  excerpt: '',
  image: '',
  imageAlt: '',
  contentHtml: '<p>Write your article content here...</p>',
  seoTitle: '',
  seoDescription: '',
  seoRobots: 'index, follow',
  seoCanonical: '',
  ogTitle: '',
  ogDescription: '',
  ogImage: '',
  twitterTitle: '',
  twitterDescription: '',
  twitterImage: '',
  jsonLdRaw: ''
};

const EMPTY_PAGE_FORM = {
  fileKey: '',
  slug: '',
  experience: 'restaurant' as 'restaurant' | 'catering' | 'landing',
  mainClass: 'landing-page',
  stylesheetsText: '/assets/css/pages/landing-page.css',
  mainHtml: '<section class="landing-section"><div class="container"><h1>New Page</h1><p>Page content goes here.</p></div></section>',
  seoTitle: '',
  seoDescription: '',
  seoRobots: 'index, follow',
  seoCanonical: '',
  ogTitle: '',
  ogDescription: '',
  ogImage: '',
  twitterTitle: '',
  twitterDescription: '',
  twitterImage: '',
  jsonLdRaw: '[]'
};

const PROTECTED_PAGE_KEYS = new Set(['index', 'blog', 'restaurant', 'food-truck']);

function OgImageUploadControl({
  value,
  uploading,
  onChange,
  onUploadFile
}: {
  value: string;
  uploading: boolean;
  onChange: (next: string) => void;
  onUploadFile: (file: File) => void;
}) {
  return (
    <>
      <div className="mm-og-upload-row">
        <input
          className="mm-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/uploads/blog/... or https://..."
        />
        <label className={`mm-btn mm-btn--secondary mm-btn--sm mm-og-upload-btn ${uploading ? 'is-disabled' : ''}`}>
          {uploading ? 'Uploading...' : 'Upload OG Image'}
          <input
            type="file"
            accept="image/*"
            disabled={uploading}
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) onUploadFile(f);
            }}
          />
        </label>
      </div>
      {value && (
        <div className="mm-og-preview">
          <img src={value} alt="OG preview" />
          <span>{value}</span>
        </div>
      )}
    </>
  );
}

export function AdminDashboard({
  username,
  usingDefaultPassword,
  dbConfigured,
  mailerConfigured,
  initialPosts,
  initialPages,
  initialScripts
}: AdminDashboardProps) {
  const router = useRouter();
  const [section, setSection] = useState<AdminSection>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Blogs state
  const [posts, setPosts] = useState<BlogCard[]>(initialPosts);
  const [blogSearch, setBlogSearch] = useState('');
  const [blogCategoryFilter, setBlogCategoryFilter] = useState('all');
  const [blogPage, setBlogPage] = useState(1);
  const [blogPageSize, setBlogPageSize] = useState(15);
  const [overviewPage, setOverviewPage] = useState(1);
  const [overviewPageSize, setOverviewPageSize] = useState(5);
  const [editingBlog, setEditingBlog] = useState<typeof EMPTY_BLOG_FORM | null>(null);
  const [isNewBlog, setIsNewBlog] = useState(true);
  const [slugTouched, setSlugTouched] = useState(false);
  const [savingBlog, setSavingBlog] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingOgImage, setUploadingOgImage] = useState(false);

  // Pages CRUD state
  const [pages, setPages] = useState<PageSeoListItem[]>(initialPages);
  const [pageSearch, setPageSearch] = useState('');
  const [pageFilter, setPageFilter] = useState<'non-blog' | 'all'>('non-blog');
  const [managedPage, setManagedPage] = useState(1);
  const [managedPageSize, setManagedPageSize] = useState(15);
  const [editingPage, setEditingPage] = useState<typeof EMPTY_PAGE_FORM | null>(null);
  const [isNewPage, setIsNewPage] = useState(true);
  const [pagePreview, setPagePreview] = useState(false);
  const [savingPage, setSavingPage] = useState(false);

  // SEO state
  const [seoSearch, setSeoSearch] = useState('');
  const [seoFilter, setSeoFilter] = useState<'all' | 'core' | 'blogs'>('all');
  const [seoPage, setSeoPage] = useState(1);
  const [seoPageSize, setSeoPageSize] = useState(15);
  const [editingSeo, setEditingSeo] = useState<{
    fileKey: string;
    path: string;
    title: string;
    description: string;
    robots: string;
    canonical: string;
    ogTitle: string;
    ogDescription: string;
    ogImage: string;
    twitterTitle: string;
    twitterDescription: string;
    twitterImage: string;
    lastmod: string;
    jsonLdRaw: string;
  } | null>(null);
  const [savingSeo, setSavingSeo] = useState(false);

  // Global scripts state
  const [headScripts, setHeadScripts] = useState(initialScripts.globalHeadScripts);
  const [footerScripts, setFooterScripts] = useState(initialScripts.globalFooterScripts);
  const [savingScripts, setSavingScripts] = useState(false);

  // Submissions state
  const [submissions, setSubmissions] = useState<SubmissionRow[] | null>(null);
  const [submissionFilter, setSubmissionFilter] = useState('all');
  const [submissionPage, setSubmissionPage] = useState(1);
  const [submissionPageSize, setSubmissionPageSize] = useState(15);
  const [selectedSubmission, setSelectedSubmission] = useState<SubmissionRow | null>(null);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);

  const selectSection = (next: AdminSection) => {
    setSection(next);
    setSidebarOpen(false);
    if (next === 'submissions' && submissions === null) {
      void loadSubmissions();
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout/', { method: 'POST' });
      await showSuccessToast('Signed out');
      router.push('/admin/login/');
      router.refresh();
    } catch {
      await showErrorAlert('Sign-out Error', 'Unable to sign out right now.');
    }
  };

  const refreshData = async () => {
    try {
      const [bRes, pRes] = await Promise.all([fetch('/api/admin/blogs/'), fetch('/api/admin/seo/')]);
      const bJson = await bRes.json();
      const pJson = await pRes.json();
      if (!bRes.ok || !bJson.ok) throw new Error(bJson.error || 'Failed to refresh blogs');
      if (!pRes.ok || !pJson.ok) throw new Error(pJson.error || 'Failed to refresh pages');
      setPosts(bJson.posts);
      setPages(pJson.pages);
    } catch (err) {
      await showErrorAlert('Refresh Failed', err instanceof Error ? err.message : 'Unable to sync data.');
    }
  };

  // --- BLOG CRUD ---
  const openNewBlogModal = () => {
    const today = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
    setIsNewBlog(true);
    setSlugTouched(false);
    setEditingBlog({ ...EMPTY_BLOG_FORM, dateLabel: today });
  };

  const openEditBlogModal = async (href: string) => {
    try {
      const key = href.replace(/^\/+|\/+$/g, '').split('/').join('__');
      const res = await fetch(`/api/admin/blogs/${encodeURIComponent(key)}/`);
      const data = await res.json();
      if (!res.ok || !data.ok) {
        await showErrorAlert('Load Error', data.error || 'Could not load blog post.');
        return;
      }
      const p = data.post;
      setIsNewBlog(false);
      setSlugTouched(true);
      setEditingBlog({
        slug: p.slug,
        title: p.title,
        category: p.category || 'Journal',
        dateLabel: p.dateLabel || '',
        readTime: p.readTime || '4 min read',
        excerpt: p.excerpt || '',
        image: p.image || '',
        imageAlt: p.imageAlt || '',
        contentHtml: p.contentHtml || '',
        seoTitle: p.seo?.title || '',
        seoDescription: p.seo?.description || '',
        seoRobots: p.seo?.robots || 'index, follow',
        seoCanonical: p.seo?.canonical || '',
        ogTitle: p.seo?.openGraph?.['og:title'] || '',
        ogDescription: p.seo?.openGraph?.['og:description'] || '',
        ogImage: p.seo?.openGraph?.['og:image'] || '',
        twitterTitle: p.seo?.twitter?.['twitter:title'] || '',
        twitterDescription: p.seo?.twitter?.['twitter:description'] || '',
        twitterImage: p.seo?.twitter?.['twitter:image'] || '',
        jsonLdRaw: p.seo?.jsonLd ? JSON.stringify(p.seo.jsonLd, null, 2) : ''
      });
    } catch {
      await showErrorAlert('Network Error', 'Failed to fetch blog post details.');
    }
  };

  const uploadImageFile = async (file: File): Promise<string | null> => {
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload/', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        await showErrorAlert('Upload Failed', data.error || 'Could not upload image.');
        return null;
      }
      await showSuccessToast('Image uploaded');
      return data.url as string;
    } catch {
      await showErrorAlert('Upload Error', 'Network error while uploading image.');
      return null;
    }
  };

  const handleImageUpload = async (file: File) => {
    setUploadingImage(true);
    try {
      const url = await uploadImageFile(file);
      if (url) {
        setEditingBlog((prev) =>
          prev ? { ...prev, image: url, ogImage: prev.ogImage || url } : prev
        );
      }
    } finally {
      setUploadingImage(false);
    }
  };

  const handleOgImageUpload = async (
    file: File,
    onSuccess: (uploadedUrl: string) => void
  ) => {
    setUploadingOgImage(true);
    try {
      const url = await uploadImageFile(file);
      if (url) {
        onSuccess(url);
      }
    } finally {
      setUploadingOgImage(false);
    }
  };

  const handleSaveBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBlog) return;

    if (editingBlog.jsonLdRaw.trim()) {
      try {
        JSON.parse(editingBlog.jsonLdRaw);
      } catch {
        await showErrorAlert('Invalid JSON-LD', 'Please fix JSON syntax in the Structured Data field.');
        return;
      }
    }

    setSavingBlog(true);
    try {
      const res = await fetch('/api/admin/blogs/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingBlog)
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        await showErrorAlert('Save Failed', data.error || 'Failed to save blog post.');
        return;
      }
      await refreshData();
      setEditingBlog(null);
      await showSuccessToast(isNewBlog ? `Published ${data.href}` : `Updated ${data.href}`);
    } catch {
      await showErrorAlert('Network Error', 'Could not save blog post.');
    } finally {
      setSavingBlog(false);
    }
  };

  const handleDeleteBlog = async (href: string) => {
    const confirmed = await showConfirmDelete(
      'Delete Blog Post?',
      `This will permanently remove ${href} from the website and database.`
    );
    if (!confirmed) return;

    try {
      const key = href.replace(/^\/+|\/+$/g, '').split('/').join('__');
      const res = await fetch(`/api/admin/blogs/${encodeURIComponent(key)}/`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        await showErrorAlert('Delete Failed', data.error || 'Failed to delete blog post.');
        return;
      }
      await refreshData();
      await showSuccessToast(`Deleted ${href}`);
    } catch {
      await showErrorAlert('Network Error', 'Could not delete blog post.');
    }
  };

  // --- PAGES CRUD ---
  const openNewPageModal = () => {
    setIsNewPage(true);
    setPagePreview(false);
    setEditingPage({ ...EMPTY_PAGE_FORM });
  };

  const openEditPageModal = async (fileKey: string) => {
    if (fileKey === 'blog') {
      await openEditSeoModal('blog');
      return;
    }
    try {
      const res = await fetch(`/api/admin/pages/${encodeURIComponent(fileKey)}/`);
      const data = await res.json();
      if (!res.ok || !data.ok) {
        await showErrorAlert('Load Error', data.error || 'Could not load page.');
        return;
      }
      const p = data.page;
      setIsNewPage(false);
      setPagePreview(false);
      setEditingPage({
        fileKey: p.fileKey,
        slug: p.path === '/' ? '/' : p.path.replace(/^\/+|\/+$/g, ''),
        experience: p.experience || 'restaurant',
        mainClass: p.mainClass || '',
        stylesheetsText: (p.stylesheets || []).join(', '),
        mainHtml: p.mainHtml || '',
        seoTitle: p.seo?.title || '',
        seoDescription: p.seo?.description || '',
        seoRobots: p.seo?.robots || 'index, follow',
        seoCanonical: p.seo?.canonical || '',
        ogTitle: p.seo?.openGraph?.['og:title'] || '',
        ogDescription: p.seo?.openGraph?.['og:description'] || '',
        ogImage: p.seo?.openGraph?.['og:image'] || '',
        twitterTitle: p.seo?.twitter?.['twitter:title'] || '',
        twitterDescription: p.seo?.twitter?.['twitter:description'] || '',
        twitterImage: p.seo?.twitter?.['twitter:image'] || '',
        jsonLdRaw: p.seo?.jsonLd ? JSON.stringify(p.seo.jsonLd, null, 2) : '[]'
      });
    } catch {
      await showErrorAlert('Network Error', 'Failed to fetch page details.');
    }
  };

  const handleSavePage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPage) return;

    if (editingPage.jsonLdRaw.trim()) {
      try {
        JSON.parse(editingPage.jsonLdRaw);
      } catch {
        await showErrorAlert('Invalid JSON-LD', 'Please fix JSON syntax in the Structured Data field.');
        return;
      }
    }

    setSavingPage(true);
    try {
      const stylesheets = editingPage.stylesheetsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch('/api/admin/pages/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...editingPage,
          stylesheets
        })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        await showErrorAlert('Save Failed', data.error || 'Could not save page.');
        return;
      }
      await refreshData();
      setEditingPage(null);
      await showSuccessToast(isNewPage ? `Created page ${data.path}` : `Updated page ${data.path}`);
    } catch {
      await showErrorAlert('Network Error', 'Could not save page.');
    } finally {
      setSavingPage(false);
    }
  };

  const handleDeletePage = async (fileKey: string, pagePath: string) => {
    if (PROTECTED_PAGE_KEYS.has(fileKey)) {
      await showErrorAlert('Protected Route', `Core page ${pagePath} cannot be deleted.`);
      return;
    }
    const confirmed = await showConfirmDelete(
      'Delete Page?',
      `This will permanently delete ${pagePath} and remove it from the sitemap.`
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/admin/pages/${encodeURIComponent(fileKey)}/`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        await showErrorAlert('Delete Failed', data.error || 'Could not delete page.');
        return;
      }
      await refreshData();
      await showSuccessToast(`Deleted ${pagePath}`);
    } catch {
      await showErrorAlert('Network Error', 'Could not delete page.');
    }
  };

  // --- SEO CRUD ---
  const openEditSeoModal = async (fileKey: string) => {
    try {
      const res = await fetch(`/api/admin/seo/?fileKey=${encodeURIComponent(fileKey)}`);
      const data = await res.json();
      if (!res.ok || !data.ok) {
        await showErrorAlert('Load Error', data.error || 'Failed to load SEO record.');
        return;
      }
      const p = data.page;
      setEditingSeo({
        fileKey: p.fileKey,
        path: p.path,
        title: p.seo.title || '',
        description: p.seo.description || '',
        robots: p.seo.robots || 'index, follow',
        canonical: p.seo.canonical || '',
        ogTitle: p.seo.openGraph?.['og:title'] || '',
        ogDescription: p.seo.openGraph?.['og:description'] || '',
        ogImage: p.seo.openGraph?.['og:image'] || '',
        twitterTitle: p.seo.twitter?.['twitter:title'] || '',
        twitterDescription: p.seo.twitter?.['twitter:description'] || '',
        twitterImage: p.seo.twitter?.['twitter:image'] || '',
        lastmod: p.seo.lastmod || new Date().toISOString().slice(0, 10),
        jsonLdRaw: p.seo.jsonLd ? JSON.stringify(p.seo.jsonLd, null, 2) : '[]'
      });
    } catch {
      await showErrorAlert('Network Error', 'Could not fetch SEO metadata.');
    }
  };

  const handleSaveSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSeo) return;

    if (editingSeo.jsonLdRaw.trim()) {
      try {
        JSON.parse(editingSeo.jsonLdRaw);
      } catch {
        await showErrorAlert('Invalid JSON-LD', 'Structured data must be valid JSON.');
        return;
      }
    }

    setSavingSeo(true);
    try {
      const res = await fetch('/api/admin/seo/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingSeo)
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        await showErrorAlert('Save Failed', data.error || 'Failed to save SEO metadata.');
        return;
      }
      await refreshData();
      setEditingSeo(null);
      await showSuccessToast(`SEO updated for ${data.path}`);
    } catch {
      await showErrorAlert('Network Error', 'Could not update SEO metadata.');
    } finally {
      setSavingSeo(false);
    }
  };

  // --- GLOBAL SCRIPTS ---
  const handleSaveScripts = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingScripts(true);
    try {
      const res = await fetch('/api/admin/settings/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          globalHeadScripts: headScripts,
          globalFooterScripts: footerScripts
        })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        await showErrorAlert('Save Failed', data.error || 'Failed to save global scripts.');
        return;
      }
      await showSuccessToast('Global header & footer scripts saved');
    } catch {
      await showErrorAlert('Network Error', 'Could not save global scripts.');
    } finally {
      setSavingScripts(false);
    }
  };

  // --- SUBMISSIONS ---
  const loadSubmissions = async () => {
    setLoadingSubmissions(true);
    try {
      const res = await fetch('/api/admin/submissions/');
      const data = await res.json();
      if (!res.ok || !data.ok) {
        await showErrorAlert('Load Error', data.error || 'Could not load submissions.');
        return;
      }
      setSubmissions(data.rows || []);
    } catch {
      await showErrorAlert('Network Error', 'Could not fetch submissions.');
    } finally {
      setLoadingSubmissions(false);
    }
  };

  const handleDeleteSubmission = async (id: number) => {
    const confirmed = await showConfirmDelete(
      'Delete Submission?',
      `Permanently delete submission #${id} from MySQL?`
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/admin/submissions/${id}/`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        await showErrorAlert('Delete Failed', data.error || 'Could not delete submission.');
        return;
      }
      setSubmissions((prev) => (prev ? prev.filter((item) => item.id !== id) : prev));
      if (selectedSubmission?.id === id) setSelectedSubmission(null);
      await showSuccessToast(`Deleted submission #${id}`);
    } catch {
      await showErrorAlert('Network Error', 'Could not delete submission.');
    }
  };

  // Derived lists
  const blogCategories = [...new Set(posts.map((p) => p.category || 'Journal'))];
  const filteredPosts = posts.filter((p) => {
    if (blogCategoryFilter !== 'all' && p.category !== blogCategoryFilter) return false;
    const q = blogSearch.trim().toLowerCase();
    if (!q) return true;
    return p.title.toLowerCase().includes(q) || p.href.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
  });

  const nonBlogPagesCount = pages.filter((p) => !p.isBlogPost).length;
  const filteredManagedPages = pages.filter((p) => {
    if (pageFilter === 'non-blog' && p.isBlogPost) return false;
    const q = pageSearch.trim().toLowerCase();
    if (!q) return true;
    return p.path.toLowerCase().includes(q) || p.title.toLowerCase().includes(q);
  });

  const filteredSeoPages = pages.filter((p) => {
    if (seoFilter === 'core' && p.isBlogPost) return false;
    if (seoFilter === 'blogs' && !p.isBlogPost) return false;
    const q = seoSearch.trim().toLowerCase();
    if (!q) return true;
    return p.path.toLowerCase().includes(q) || p.title.toLowerCase().includes(q);
  });

  const filteredSubmissions = (submissions || []).filter((s) =>
    submissionFilter === 'all' ? true : s.category === submissionFilter
  );

  // Paginated slices
  const paginate = <T,>(items: T[], page: number, pageSize: number) => {
    const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const start = (safePage - 1) * pageSize;
    return { safePage, slice: items.slice(start, start + pageSize) };
  };

  const overviewPaged = paginate(posts, overviewPage, overviewPageSize);
  const blogsPaged = paginate(filteredPosts, blogPage, blogPageSize);
  const pagesPaged = paginate(filteredManagedPages, managedPage, managedPageSize);
  const seoPaged = paginate(filteredSeoPages, seoPage, seoPageSize);
  const submissionsPaged = paginate(filteredSubmissions, submissionPage, submissionPageSize);

  const sectionMeta: Record<AdminSection, { title: string; sub: string }> = {
    overview: { title: 'Dashboard Overview', sub: 'Site inventory, health checks, and quick actions' },
    blogs: { title: 'Blog Posts (CRUD)', sub: 'Create, edit, upload media, and manage blog SEO' },
    pages: { title: 'Pages Manager (CRUD)', sub: 'Create, edit HTML content, or delete site pages' },
    seo: { title: 'Dynamic SEO Manager', sub: 'Update titles, meta descriptions, OG tags, and JSON-LD' },
    scripts: { title: 'Global Header & Footer Scripts', sub: 'Inject tracking codes, verification metas, and widgets' },
    submissions: { title: 'Bookings & Contact Submissions', sub: 'Inspect and manage leads stored in MySQL' }
  };

  return (
    <div className="mm-admin-layout">
      <div
        className={`mm-sidebar-backdrop ${sidebarOpen ? 'is-open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`mm-sidebar ${sidebarOpen ? 'is-open' : ''}`} aria-label="Admin sidebar">
        <div className="mm-sidebar__brand">
          <img src="/assets/images/imgi_12_Meat-Mechanics-Main-Logo-1980x935.png" alt="Meat Mechanics" />
          <div>
            <h1>Meat Mechanics</h1>
            <span>Admin CMS</span>
          </div>
        </div>

        <nav className="mm-sidebar__nav">
          <div className="mm-sidebar__section-label">Workspace</div>
          <button
            type="button"
            className={`mm-nav-item ${section === 'overview' ? 'is-active' : ''}`}
            onClick={() => selectSection('overview')}
          >
            <span className="mm-nav-item__left">
              <svg className="mm-nav-item__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
              </svg>
              Overview
            </span>
          </button>

          <div className="mm-sidebar__section-label">Content &amp; SEO</div>
          <button
            type="button"
            className={`mm-nav-item ${section === 'blogs' ? 'is-active' : ''}`}
            onClick={() => selectSection('blogs')}
          >
            <span className="mm-nav-item__left">
              <svg className="mm-nav-item__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              </svg>
              Blog Posts
            </span>
            <span className="mm-nav-item__count">{posts.length}</span>
          </button>

          <button
            type="button"
            className={`mm-nav-item ${section === 'pages' ? 'is-active' : ''}`}
            onClick={() => selectSection('pages')}
          >
            <span className="mm-nav-item__left">
              <svg className="mm-nav-item__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
              Pages 
            </span>
            <span className="mm-nav-item__count">{nonBlogPagesCount}</span>
          </button>

          <button
            type="button"
            className={`mm-nav-item ${section === 'seo' ? 'is-active' : ''}`}
            onClick={() => selectSection('seo')}
          >
            <span className="mm-nav-item__left">
              <svg className="mm-nav-item__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              Dynamic SEO
            </span>
            <span className="mm-nav-item__count">{pages.length}</span>
          </button>

          <div className="mm-sidebar__section-label">Site Settings</div>
          <button
            type="button"
            className={`mm-nav-item ${section === 'scripts' ? 'is-active' : ''}`}
            onClick={() => selectSection('scripts')}
          >
            <span className="mm-nav-item__left">
              <svg className="mm-nav-item__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="16 18 22 12 16 6" />
                <polyline points="8 6 2 12 8 18" />
              </svg>
              Global Scripts
            </span>
          </button>

          <button
            type="button"
            className={`mm-nav-item ${section === 'submissions' ? 'is-active' : ''}`}
            onClick={() => selectSection('submissions')}
          >
            <span className="mm-nav-item__left">
              <svg className="mm-nav-item__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                <polyline points="22,6 12,13 2,6" />
              </svg>
              Submissions
            </span>
          </button>
        </nav>

        <div className="mm-sidebar__footer">
          <div className="mm-status-pills">
            <div>
              <span className={`mm-status-dot ${dbConfigured ? 'mm-status-dot--ok' : 'mm-status-dot--warn'}`} />
              MySQL: {dbConfigured ? 'Configured' : 'JSON Fallback'}
            </div>
            <div>
              <span className={`mm-status-dot ${mailerConfigured ? 'mm-status-dot--ok' : 'mm-status-dot--warn'}`} />
              SMTP Mailer: {mailerConfigured ? 'Ready' : 'Not Configured'}
            </div>
          </div>
          <Link className="mm-btn mm-btn--secondary" href="/" target="_blank">
            View Live Site ↗
          </Link>
          <button className="mm-btn mm-btn--danger" type="button" onClick={handleLogout}>
            Sign Out ({username})
          </button>
        </div>
      </aside>

      <div className="mm-main">
        <header className="mm-topbar">
          <div className="mm-topbar__left">
            <button
              className="mm-mobile-toggle"
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              ☰ Menu
            </button>
            <div>
              <h2 className="mm-topbar__title">{sectionMeta[section].title}</h2>
              <div className="mm-topbar__sub">{sectionMeta[section].sub}</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button className="mm-btn mm-btn--secondary mm-btn--sm" type="button" onClick={refreshData}>
              ↻ Sync
            </button>
            <button className="mm-btn mm-btn--primary mm-btn--sm" type="button" onClick={openNewBlogModal}>
              + New Blog Post
            </button>
            <button className="mm-btn mm-btn--secondary mm-btn--sm" type="button" onClick={openNewPageModal}>
              + New Page
            </button>
          </div>
        </header>

        <div className="mm-content">
          {usingDefaultPassword && (
            <div className="mm-admin-banner">
              <strong>Security notice:</strong> Using fallback dev password. Set <code>ADMIN_USERNAME</code>,{' '}
              <code>ADMIN_PASSWORD</code>, and <code>ADMIN_SESSION_SECRET</code> in <code>.env.local</code> before
              deploying.
            </div>
          )}

          {!dbConfigured && (
            <div className="mm-admin-banner">
              <strong>File storage mode:</strong> MySQL env vars are not configured yet, so edits save to{' '}
              <code>src/data/</code> JSON files. Set <code>MYSQL_*</code> in <code>.env.local</code> and run{' '}
              <code>npm run db:seed</code> to sync with MySQL.
            </div>
          )}

          {/* OVERVIEW SECTION */}
          {section === 'overview' && (
            <>
              <div className="mm-kpi-grid">
                <div className="mm-kpi-card">
                  <div className="mm-kpi-card__label">Total Website Pages</div>
                  <div className="mm-kpi-card__value">{pages.length}</div>
                  <div className="mm-kpi-card__hint">{nonBlogPagesCount} core &amp; landing pages</div>
                </div>
                <div className="mm-kpi-card">
                  <div className="mm-kpi-card__label">Published Blog Posts</div>
                  <div className="mm-kpi-card__value">{posts.length}</div>
                  <div className="mm-kpi-card__hint">{blogCategories.length} categories</div>
                </div>
                <div className="mm-kpi-card">
                  <div className="mm-kpi-card__label">Database Storage</div>
                  <div className="mm-kpi-card__value">{dbConfigured ? 'MySQL' : 'JSON'}</div>
                  <div className="mm-kpi-card__hint">
                    {dbConfigured ? 'Connected via mysql2 pool' : 'Fallback local files'}
                  </div>
                </div>
                <div className="mm-kpi-card">
                  <div className="mm-kpi-card__label">Global Scripts</div>
                  <div className="mm-kpi-card__value">
                    {headScripts.trim() || footerScripts.trim() ? 'Active' : 'Empty'}
                  </div>
                  <div className="mm-kpi-card__hint">Head + Footer injection</div>
                </div>
              </div>

              <div className="mm-admin-grid">
                <div className="mm-admin-card">
                  <h3 style={{ marginTop: 0 }}>Quick Actions</h3>
                  <p style={{ color: '#9eb3b3', fontSize: '0.88rem' }}>
                    Jump straight to creating content, updating page SEO, or pasting analytics scripts.
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
                    <button className="mm-btn mm-btn--primary" type="button" onClick={openNewBlogModal}>
                      + Add Blog Post
                    </button>
                    <button className="mm-btn mm-btn--secondary" type="button" onClick={openNewPageModal}>
                      + Create Page
                    </button>
                    <button className="mm-btn mm-btn--secondary" type="button" onClick={() => selectSection('seo')}>
                      Edit SEO Metadata
                    </button>
                    <button className="mm-btn mm-btn--secondary" type="button" onClick={() => selectSection('scripts')}>
                      Global Header &amp; Footer Scripts
                    </button>
                  </div>
                </div>

                <div className="mm-admin-card">
                  <h3 style={{ marginTop: 0 }}>Latest Blog Posts</h3>
                  <div className="mm-table-wrap">
                    <table className="mm-table">
                      <tbody>
                        {overviewPaged.slice.map((p) => (
                          <tr key={p.href}>
                            <td>
                              <strong>{p.title}</strong>
                              <div style={{ fontSize: '0.75rem', color: '#9eb3b3' }}>{p.href}</div>
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <button
                                className="mm-btn mm-btn--secondary mm-btn--sm"
                                type="button"
                                onClick={() => openEditBlogModal(p.href)}
                              >
                                Edit
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <AdminPagination
                    totalItems={posts.length}
                    currentPage={overviewPaged.safePage}
                    pageSize={overviewPageSize}
                    onPageChange={setOverviewPage}
                    onPageSizeChange={setOverviewPageSize}
                    pageSizeOptions={[5, 10, 20]}
                  />
                </div>
              </div>
            </>
          )}

          {/* BLOG POSTS CRUD */}
          {section === 'blogs' && (
            <div className="mm-admin-card">
              <div className="mm-admin-row" style={{ marginBottom: '1rem' }}>
                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', flex: 1 }}>
                  <input
                    className="mm-input"
                    type="search"
                    placeholder="Search blog posts by title or slug..."
                    value={blogSearch}
                    onChange={(e) => {
                      setBlogSearch(e.target.value);
                      setBlogPage(1);
                    }}
                    style={{ maxWidth: '340px' }}
                  />
                  <select
                    className="mm-select"
                    value={blogCategoryFilter}
                    onChange={(e) => {
                      setBlogCategoryFilter(e.target.value);
                      setBlogPage(1);
                    }}
                    style={{ maxWidth: '200px' }}
                  >
                    <option value="all">All Categories</option>
                    {blogCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <button className="mm-btn mm-btn--primary" type="button" onClick={openNewBlogModal}>
                  + Add Blog Post
                </button>
              </div>

              <div className="mm-table-wrap">
                <table className="mm-table">
                  <thead>
                    <tr>
                      <th>Image</th>
                      <th>Title &amp; URL</th>
                      <th>Category</th>
                      <th>Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {blogsPaged.slice.map((post) => (
                      <tr key={post.href}>
                        <td>
                          {post.image ? (
                            <img className="mm-thumb" src={post.image} alt="" />
                          ) : (
                            <div className="mm-thumb" style={{ display: 'grid', placeItems: 'center', fontSize: '0.7rem' }}>
                              No img
                            </div>
                          )}
                        </td>
                        <td>
                          <strong>{post.title}</strong>
                          <div style={{ fontSize: '0.76rem', color: '#9eb3b3' }}>{post.href}</div>
                        </td>
                        <td>
                          <span className="mm-badge">{post.category || 'Journal'}</span>
                        </td>
                        <td>{post.date}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.4rem' }}>
                            <button
                              className="mm-btn mm-btn--secondary mm-btn--sm"
                              type="button"
                              onClick={() => openEditBlogModal(post.href)}
                            >
                              Edit
                            </button>
                            <Link className="mm-btn mm-btn--secondary mm-btn--sm" href={post.href} target="_blank">
                              View
                            </Link>
                            <button
                              className="mm-btn mm-btn--danger mm-btn--sm"
                              type="button"
                              onClick={() => handleDeleteBlog(post.href)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <AdminPagination
                totalItems={filteredPosts.length}
                currentPage={blogsPaged.safePage}
                pageSize={blogPageSize}
                onPageChange={setBlogPage}
                onPageSizeChange={setBlogPageSize}
                pageSizeOptions={[10, 15, 25, 50]}
              />
            </div>
          )}

          {/* PAGES CRUD */}
          {section === 'pages' && (
            <div className="mm-admin-card">
              <div className="mm-admin-row" style={{ marginBottom: '1rem' }}>
                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', flex: 1 }}>
                  <input
                    className="mm-input"
                    type="search"
                    placeholder="Search pages by path (/restaurant/) or title..."
                    value={pageSearch}
                    onChange={(e) => {
                      setPageSearch(e.target.value);
                      setManagedPage(1);
                    }}
                    style={{ maxWidth: '340px' }}
                  />
                  <button
                    type="button"
                    className={`mm-btn mm-btn--sm ${pageFilter === 'non-blog' ? 'mm-btn--primary' : 'mm-btn--secondary'}`}
                    onClick={() => {
                      setPageFilter('non-blog');
                      setManagedPage(1);
                    }}
                  >
                    Core &amp; Location Pages ({nonBlogPagesCount})
                  </button>
                  <button
                    type="button"
                    className={`mm-btn mm-btn--sm ${pageFilter === 'all' ? 'mm-btn--primary' : 'mm-btn--secondary'}`}
                    onClick={() => {
                      setPageFilter('all');
                      setManagedPage(1);
                    }}
                  >
                    All Pages ({pages.length})
                  </button>
                </div>
                <button className="mm-btn mm-btn--primary" type="button" onClick={openNewPageModal}>
                  + Create New Page
                </button>
              </div>

              <div className="mm-table-wrap">
                <table className="mm-table">
                  <thead>
                    <tr>
                      <th>Route Path</th>
                      <th>Layout</th>
                      <th>Title</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagesPaged.slice.map((pg) => (
                      <tr key={pg.fileKey}>
                        <td>
                          <code>{pg.path}</code>
                        </td>
                        <td>
                          <span className="mm-badge mm-badge--gold">{pg.experience}</span>
                        </td>
                        <td>{pg.title}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.4rem' }}>
                            <button
                              className="mm-btn mm-btn--secondary mm-btn--sm"
                              type="button"
                              onClick={() => openEditPageModal(pg.fileKey)}
                            >
                              Edit
                            </button>
                            <Link className="mm-btn mm-btn--secondary mm-btn--sm" href={pg.path} target="_blank">
                              View
                            </Link>
                            {!PROTECTED_PAGE_KEYS.has(pg.fileKey) && (
                              <button
                                className="mm-btn mm-btn--danger mm-btn--sm"
                                type="button"
                                onClick={() => handleDeletePage(pg.fileKey, pg.path)}
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <AdminPagination
                totalItems={filteredManagedPages.length}
                currentPage={pagesPaged.safePage}
                pageSize={managedPageSize}
                onPageChange={setManagedPage}
                onPageSizeChange={setManagedPageSize}
                pageSizeOptions={[10, 15, 25, 50]}
              />
            </div>
          )}

          {/* DYNAMIC SEO */}
          {section === 'seo' && (
            <div className="mm-admin-card">
              <div className="mm-admin-row" style={{ marginBottom: '1rem' }}>
                <input
                  className="mm-input"
                  type="search"
                  placeholder="Search pages by path (/restaurant/) or title..."
                  value={seoSearch}
                  onChange={(e) => {
                    setSeoSearch(e.target.value);
                    setSeoPage(1);
                  }}
                  style={{ maxWidth: '400px' }}
                />
                <div style={{ display: 'flex', gap: '0.45rem' }}>
                  <button
                    type="button"
                    className={`mm-btn mm-btn--sm ${seoFilter === 'all' ? 'mm-btn--primary' : 'mm-btn--secondary'}`}
                    onClick={() => {
                      setSeoFilter('all');
                      setSeoPage(1);
                    }}
                  >
                    All ({pages.length})
                  </button>
                  <button
                    type="button"
                    className={`mm-btn mm-btn--sm ${seoFilter === 'core' ? 'mm-btn--primary' : 'mm-btn--secondary'}`}
                    onClick={() => {
                      setSeoFilter('core');
                      setSeoPage(1);
                    }}
                  >
                    Core &amp; Location ({nonBlogPagesCount})
                  </button>
                  <button
                    type="button"
                    className={`mm-btn mm-btn--sm ${seoFilter === 'blogs' ? 'mm-btn--primary' : 'mm-btn--secondary'}`}
                    onClick={() => {
                      setSeoFilter('blogs');
                      setSeoPage(1);
                    }}
                  >
                    Blog Posts ({posts.length})
                  </button>
                </div>
              </div>

              <div className="mm-table-wrap">
                <table className="mm-table">
                  <thead>
                    <tr>
                      <th>Route</th>
                      <th>SEO Title</th>
                      <th>Robots</th>
                      <th>Lastmod</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {seoPaged.slice.map((page) => (
                      <tr key={page.fileKey}>
                        <td>
                          <code>{page.path}</code>
                        </td>
                        <td>{page.title}</td>
                        <td>
                          <span className="mm-badge">{page.robots || 'index, follow'}</span>
                        </td>
                        <td>{page.lastmod || '—'}</td>
                        <td>
                          <button
                            className="mm-btn mm-btn--secondary mm-btn--sm"
                            type="button"
                            onClick={() => openEditSeoModal(page.fileKey)}
                          >
                            Edit SEO
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <AdminPagination
                totalItems={filteredSeoPages.length}
                currentPage={seoPaged.safePage}
                pageSize={seoPageSize}
                onPageChange={setSeoPage}
                onPageSizeChange={setSeoPageSize}
                pageSizeOptions={[10, 15, 25, 50]}
              />
            </div>
          )}

          {/* GLOBAL SCRIPTS */}
          {section === 'scripts' && (
            <form className="mm-admin-card" onSubmit={handleSaveScripts}>
              <h3 style={{ marginTop: 0 }}>Global Header &amp; Footer Scripts</h3>
              <p style={{ color: '#9eb3b3', fontSize: '0.86rem', marginBottom: '1.15rem' }}>
                Paste global <code>&lt;meta&gt;</code>, <code>&lt;link&gt;</code>, <code>&lt;style&gt;</code>,{' '}
                <code>&lt;script&gt;</code>, or <code>&lt;noscript&gt;</code> snippets. Applied across all public pages
                immediately and isolated from <code>/admin/</code>.
              </p>

              <div className="mm-field">
                <label htmlFor="global-head-scripts">
                  <span>Global Header Scripts (&lt;head&gt;)</span>
                  <span className="mm-char-hint">{headScripts.length} chars</span>
                </label>
                <div className="mm-snippet-bar">
                  <button
                    className="mm-btn mm-btn--secondary mm-btn--sm"
                    type="button"
                    onClick={() =>
                      setHeadScripts((prev) =>
                        `${prev}\n<meta name="google-site-verification" content="YOUR_VERIFICATION_CODE" />`.trim()
                      )
                    }
                  >
                    + Site Verification Meta
                  </button>
                  <button
                    className="mm-btn mm-btn--secondary mm-btn--sm"
                    type="button"
                    onClick={() =>
                      setHeadScripts((prev) =>
                        `${prev}\n<!-- Google Analytics 4 -->\n<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>\n<script>\n  window.dataLayer = window.dataLayer || [];\n  function gtag(){dataLayer.push(arguments);}\n  gtag('js', new Date());\n  gtag('config', 'G-XXXXXXXXXX');\n</script>`.trim()
                      )
                    }
                  >
                    + GA4 Snippet
                  </button>
                </div>
                <textarea
                  id="global-head-scripts"
                  className="mm-textarea mm-textarea--code"
                  rows={10}
                  value={headScripts}
                  onChange={(e) => setHeadScripts(e.target.value)}
                  placeholder="<!-- Paste <meta>, <script>, or <link> tags for <head> -->"
                />
              </div>

              <div className="mm-field">
                <label htmlFor="global-footer-scripts">
                  <span>Global Footer Scripts (before &lt;/body&gt;)</span>
                  <span className="mm-char-hint">{footerScripts.length} chars</span>
                </label>
                <textarea
                  id="global-footer-scripts"
                  className="mm-textarea mm-textarea--code"
                  rows={10}
                  value={footerScripts}
                  onChange={(e) => setFooterScripts(e.target.value)}
                  placeholder="<!-- Paste <script>, <noscript>, or chat widgets for the footer -->"
                />
              </div>

              <button className="mm-btn mm-btn--primary" type="submit" disabled={savingScripts}>
                {savingScripts ? 'Saving Scripts...' : 'Save Global Scripts'}
              </button>
            </form>
          )}

          {/* SUBMISSIONS */}
          {section === 'submissions' && (
            <div className="mm-admin-card">
              <div className="mm-admin-row" style={{ marginBottom: '1rem' }}>
                <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <select
                    className="mm-select"
                    value={submissionFilter}
                    onChange={(e) => {
                      setSubmissionFilter(e.target.value);
                      setSubmissionPage(1);
                    }}
                    style={{ maxWidth: '240px' }}
                  >
                    <option value="all">All Categories</option>
                    <option value="Table Booking">Table Booking</option>
                    <option value="Contact Enquiry">Contact Enquiry</option>
                    <option value="Catering & Event Enquiry">Catering &amp; Event Enquiry</option>
                    <option value="Offer Redemption">Offer Redemption</option>
                  </select>
                </div>
                <button className="mm-btn mm-btn--secondary" type="button" onClick={loadSubmissions}>
                  ↻ Refresh
                </button>
              </div>

              {!dbConfigured ? (
                <p style={{ color: '#9eb3b3' }}>
                  Configure MySQL in <code>.env.local</code> and run <code>npm run db:seed</code> to store and manage
                  form submissions here.
                </p>
              ) : loadingSubmissions ? (
                <p>Loading submissions...</p>
              ) : filteredSubmissions.length === 0 ? (
                <p style={{ color: '#9eb3b3' }}>No form submissions found.</p>
              ) : (
                <div className="mm-table-wrap">
                  <table className="mm-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Type</th>
                        <th>Visitor</th>
                        <th>Event / Booking</th>
                        <th>Email</th>
                        <th>Submitted</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {submissionsPaged.slice.map((s) => (
                        <tr key={s.id}>
                          <td>#{s.id}</td>
                          <td>
                            <span className="mm-badge">{s.category}</span>
                            <div style={{ fontSize: '0.74rem', color: '#9eb3b3', marginTop: '0.2rem' }}>{s.page_path}</div>
                          </td>
                          <td>
                            <strong>{s.full_name}</strong>
                            <div>{s.email}</div>
                            {s.phone && <div>{s.phone}</div>}
                          </td>
                          <td>
                            {(s.booking_date || s.event_date) && (
                              <div>
                                {s.booking_date || s.event_date} {s.booking_time || s.event_time || ''}
                              </div>
                            )}
                            {s.guests && <div>Guests: {s.guests}</div>}
                          </td>
                          <td>
                            <span className={`mm-badge ${s.email_sent ? 'mm-badge--ok' : 'mm-badge--err'}`}>
                              {s.email_sent ? 'Sent' : 'Not Sent'}
                            </span>
                          </td>
                          <td>{new Date(s.created_at).toLocaleString()}</td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.4rem' }}>
                              <button
                                className="mm-btn mm-btn--secondary mm-btn--sm"
                                type="button"
                                onClick={() => setSelectedSubmission(s)}
                              >
                                Details
                              </button>
                              <button
                                className="mm-btn mm-btn--danger mm-btn--sm"
                                type="button"
                                onClick={() => handleDeleteSubmission(s.id)}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {dbConfigured && !loadingSubmissions && filteredSubmissions.length > 0 && (
                <AdminPagination
                  totalItems={filteredSubmissions.length}
                  currentPage={submissionsPaged.safePage}
                  pageSize={submissionPageSize}
                  onPageChange={setSubmissionPage}
                  onPageSizeChange={setSubmissionPageSize}
                  pageSizeOptions={[10, 15, 25, 50]}
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* BLOG CRUD MODAL */}
      {editingBlog && (
        <div className="mm-modal-backdrop" role="dialog" aria-modal="true" aria-label="Blog Editor">
          <form className="mm-modal mm-modal--blog" onSubmit={handleSaveBlog}>
            <div className="mm-admin-row" style={{ marginBottom: '1.25rem' }}>
              <div>
                <h2 style={{ margin: 0 }}>{isNewBlog ? 'Draft New Story' : 'Refine Article'}</h2>
                <div style={{ fontSize: '0.8rem', color: '#9eb3b3', marginTop: '0.2rem' }}>
                  {isNewBlog
                    ? 'Create and publish a blog article with visual blocks, SEO snippets, and HTML mode.'
                    : `Editing /${editingBlog.slug}/`}
                </div>
              </div>
              <button
                className="mm-btn mm-btn--secondary mm-btn--sm"
                type="button"
                onClick={() => setEditingBlog(null)}
              >
                Close
              </button>
            </div>

            <div className="mm-blog-top-grid">
              <div>
                <div className="mm-admin-grid">
                  <div className="mm-field">
                    <label>Article Title *</label>
                    <input
                      className="mm-input"
                      placeholder="Article headline..."
                      value={editingBlog.title}
                      onChange={(e) => {
                        const title = e.target.value;
                        const generatedSlug = title
                          .trim()
                          .toLowerCase()
                          .replace(/\s+/g, '-')
                          .replace(/[^a-z0-9-]/g, '')
                          .replace(/-+/g, '-')
                          .replace(/^-|-$/g, '');
                        setEditingBlog((prev) =>
                          prev
                            ? {
                                ...prev,
                                title,
                                slug: isNewBlog && !slugTouched ? generatedSlug : prev.slug
                              }
                            : prev
                        );
                      }}
                      required
                    />
                  </div>

                  <div className="mm-field">
                    <label>URL Handle (Slug) *</label>
                    <input
                      className="mm-input"
                      value={editingBlog.slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setEditingBlog({ ...editingBlog, slug: e.target.value });
                      }}
                      placeholder="my-awesome-bbq-guide"
                      readOnly={!isNewBlog}
                      required
                    />
                  </div>

                  <div className="mm-field">
                    <label>Category</label>
                    <input
                      className="mm-input"
                      value={editingBlog.category}
                      onChange={(e) => setEditingBlog({ ...editingBlog, category: e.target.value })}
                      placeholder="Journal or BBQ Catering"
                    />
                  </div>

                  <div className="mm-field">
                    <label>Published Date &amp; Read Time</label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <input
                        className="mm-input"
                        value={editingBlog.dateLabel}
                        onChange={(e) => setEditingBlog({ ...editingBlog, dateLabel: e.target.value })}
                        placeholder="Dec 31, 2026"
                      />
                      <input
                        className="mm-input"
                        value={editingBlog.readTime}
                        onChange={(e) => setEditingBlog({ ...editingBlog, readTime: e.target.value })}
                        placeholder="4 min read"
                      />
                    </div>
                  </div>
                </div>

                <div className="mm-field">
                  <label>Short Excerpt</label>
                  <textarea
                    className="mm-textarea"
                    rows={2}
                    placeholder="A brief teaser for the blog listing card..."
                    value={editingBlog.excerpt}
                    onChange={(e) => setEditingBlog({ ...editingBlog, excerpt: e.target.value })}
                  />
                </div>
              </div>

              <div className="mm-field">
                <label>Cover Imagery</label>
                <div className="mm-cover-uploader">
                  {editingBlog.image ? (
                    <>
                      <img src={editingBlog.image} alt={editingBlog.imageAlt || editingBlog.title || 'Preview'} />
                      <div className="mm-cover-uploader__overlay">
                        <label className="mm-btn mm-btn--primary mm-btn--sm" style={{ cursor: 'pointer' }}>
                          {uploadingImage ? 'Uploading...' : 'Replace Image'}
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingImage}
                            style={{ display: 'none' }}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              e.target.value = '';
                              if (f) void handleImageUpload(f);
                            }}
                          />
                        </label>
                      </div>
                      <button
                        type="button"
                        className="mm-cover-uploader__remove"
                        title="Remove cover image"
                        onClick={() => setEditingBlog({ ...editingBlog, image: '' })}
                      >
                        ×
                      </button>
                    </>
                  ) : (
                    <label className="mm-cover-uploader__empty">
                      <strong>{uploadingImage ? 'Uploading...' : 'Tap to Upload Cover'}</strong>
                      <span>PNG, JPG, WEBP, GIF</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingImage}
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          if (f) void handleImageUpload(f);
                        }}
                      />
                    </label>
                  )}
                </div>
                <input
                  className="mm-input"
                  style={{ marginTop: '0.5rem' }}
                  value={editingBlog.image}
                  onChange={(e) => setEditingBlog({ ...editingBlog, image: e.target.value })}
                  placeholder="/uploads/blog/..."
                />
                <input
                  className="mm-input"
                  style={{ marginTop: '0.45rem' }}
                  value={editingBlog.imageAlt}
                  onChange={(e) => setEditingBlog({ ...editingBlog, imageAlt: e.target.value })}
                  placeholder="Cover image alt text"
                />
              </div>
            </div>

            <div className="mm-field">
              <label>Main Content Structure (Visual &amp; HTML Editor) *</label>
              <BlogRichEditor
                value={editingBlog.contentHtml}
                onChange={(html) => setEditingBlog((prev) => (prev ? { ...prev, contentHtml: html } : prev))}
              />
            </div>

            <hr style={{ borderColor: 'rgba(255,255,255,0.1)', margin: '1.15rem 0' }} />
            <h3 style={{ marginTop: 0, fontSize: '1rem', color: '#c9a45c' }}>SEO &amp; Meta Tags</h3>

            <div className="mm-admin-grid">
              <div className="mm-field">
                <label>
                  <span>SEO Title</span>
                  <span className={`mm-char-hint ${editingBlog.seoTitle.length > 60 ? 'is-warn' : ''}`}>
                    {editingBlog.seoTitle.length}/60
                  </span>
                </label>
                <input
                  className="mm-input"
                  value={editingBlog.seoTitle}
                  onChange={(e) => setEditingBlog({ ...editingBlog, seoTitle: e.target.value })}
                  placeholder="Defaults to Article Title - Meat Mechanics"
                />
              </div>
              <div className="mm-field">
                <label>Robots</label>
                <input
                  className="mm-input"
                  value={editingBlog.seoRobots}
                  onChange={(e) => setEditingBlog({ ...editingBlog, seoRobots: e.target.value })}
                />
              </div>
            </div>

            <div className="mm-field">
              <label>
                <span>Meta Description</span>
                <span className={`mm-char-hint ${editingBlog.seoDescription.length > 160 ? 'is-warn' : ''}`}>
                  {editingBlog.seoDescription.length}/160
                </span>
              </label>
              <textarea
                className="mm-textarea"
                rows={2}
                value={editingBlog.seoDescription}
                onChange={(e) => setEditingBlog({ ...editingBlog, seoDescription: e.target.value })}
              />
            </div>

            <div className="mm-admin-grid">
              <div className="mm-field">
                <label>Canonical URL</label>
                <input
                  className="mm-input"
                  value={editingBlog.seoCanonical}
                  onChange={(e) => setEditingBlog({ ...editingBlog, seoCanonical: e.target.value })}
                  placeholder="https://meatmechanics.com.au/your-slug/"
                />
              </div>
              <div className="mm-field">
                <label>OG Image URL</label>
                <OgImageUploadControl
                  value={editingBlog.ogImage}
                  uploading={uploadingOgImage}
                  onChange={(next) => setEditingBlog({ ...editingBlog, ogImage: next })}
                  onUploadFile={(file) =>
                    void handleOgImageUpload(file, (url) =>
                      setEditingBlog((prev) =>
                        prev
                          ? { ...prev, ogImage: url, twitterImage: prev.twitterImage || url }
                          : prev
                      )
                    )
                  }
                />
              </div>
            </div>

            <div className="mm-field">
              <label>Custom JSON-LD Schema (Optional JSON)</label>
              <textarea
                className="mm-textarea mm-textarea--code"
                rows={4}
                value={editingBlog.jsonLdRaw}
                onChange={(e) => setEditingBlog({ ...editingBlog, jsonLdRaw: e.target.value })}
                placeholder="Leave blank to auto-generate BlogPosting schema"
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
              <button className="mm-btn mm-btn--secondary" type="button" onClick={() => setEditingBlog(null)}>
                Cancel
              </button>
              <button className="mm-btn mm-btn--primary" type="submit" disabled={savingBlog}>
                {savingBlog ? 'Saving...' : isNewBlog ? 'Save & Publish Story' : 'Update Article'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PAGE CRUD MODAL */}
      {editingPage && (
        <div className="mm-modal-backdrop" role="dialog" aria-modal="true" aria-label="Page Editor">
          <form className="mm-modal" onSubmit={handleSavePage}>
            <div className="mm-admin-row" style={{ marginBottom: '1rem' }}>
              <h2 style={{ margin: 0 }}>{isNewPage ? 'Create New Page' : 'Edit Page Content & SEO'}</h2>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  className="mm-btn mm-btn--secondary mm-btn--sm"
                  type="button"
                  onClick={() => setPagePreview((p) => !p)}
                >
                  {pagePreview ? 'Edit HTML' : 'Preview HTML'}
                </button>
                <button
                  className="mm-btn mm-btn--secondary mm-btn--sm"
                  type="button"
                  onClick={() => setEditingPage(null)}
                >
                  Close
                </button>
              </div>
            </div>

            <div className="mm-admin-grid">
              <div className="mm-field">
                <label>URL Slug *</label>
                <input
                  className="mm-input"
                  value={editingPage.slug}
                  onChange={(e) => setEditingPage({ ...editingPage, slug: e.target.value })}
                  placeholder="bbq-catering-melbourne-cbd"
                  readOnly={!isNewPage}
                  required
                />
              </div>

              <div className="mm-field">
                <label>Header &amp; Footer Experience</label>
                <select
                  className="mm-select"
                  value={editingPage.experience}
                  onChange={(e) =>
                    setEditingPage({
                      ...editingPage,
                      experience: e.target.value as 'restaurant' | 'catering' | 'landing'
                    })
                  }
                >
                  <option value="restaurant">Restaurant Header &amp; Footer</option>
                  <option value="catering">Catering / Food Truck Header &amp; Footer</option>
                  <option value="landing">Landing (No Header/Footer)</option>
                </select>
              </div>

              <div className="mm-field">
                <label>Main Element Class</label>
                <input
                  className="mm-input"
                  value={editingPage.mainClass}
                  onChange={(e) => setEditingPage({ ...editingPage, mainClass: e.target.value })}
                  placeholder="landing-page"
                />
              </div>

              <div className="mm-field">
                <label>Page Stylesheets (comma separated)</label>
                <input
                  className="mm-input"
                  value={editingPage.stylesheetsText}
                  onChange={(e) => setEditingPage({ ...editingPage, stylesheetsText: e.target.value })}
                />
              </div>
            </div>

            <div className="mm-field">
              <label>Page HTML (&lt;main&gt; inner HTML) *</label>
              {pagePreview ? (
                <div className="mm-preview-box" dangerouslySetInnerHTML={{ __html: editingPage.mainHtml }} />
              ) : (
                <textarea
                  className="mm-textarea mm-textarea--code"
                  rows={8}
                  value={editingPage.mainHtml}
                  onChange={(e) => setEditingPage({ ...editingPage, mainHtml: e.target.value })}
                  required
                />
              )}
            </div>

            <hr style={{ borderColor: 'rgba(255,255,255,0.1)', margin: '1rem 0' }} />
            <h3 style={{ marginTop: 0, fontSize: '1rem', color: '#c9a45c' }}>Page SEO Metadata</h3>

            <div className="mm-admin-grid">
              <div className="mm-field">
                <label>SEO Title *</label>
                <input
                  className="mm-input"
                  value={editingPage.seoTitle}
                  onChange={(e) => setEditingPage({ ...editingPage, seoTitle: e.target.value })}
                  required
                />
              </div>
              <div className="mm-field">
                <label>Robots</label>
                <input
                  className="mm-input"
                  value={editingPage.seoRobots}
                  onChange={(e) => setEditingPage({ ...editingPage, seoRobots: e.target.value })}
                />
              </div>
            </div>

            <div className="mm-field">
              <label>Meta Description</label>
              <textarea
                className="mm-textarea"
                rows={2}
                value={editingPage.seoDescription}
                onChange={(e) => setEditingPage({ ...editingPage, seoDescription: e.target.value })}
              />
            </div>

            <div className="mm-field">
              <label>JSON-LD Structured Data</label>
              <textarea
                className="mm-textarea mm-textarea--code"
                rows={4}
                value={editingPage.jsonLdRaw}
                onChange={(e) => setEditingPage({ ...editingPage, jsonLdRaw: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
              <button className="mm-btn mm-btn--secondary" type="button" onClick={() => setEditingPage(null)}>
                Cancel
              </button>
              <button className="mm-btn mm-btn--primary" type="submit" disabled={savingPage}>
                {savingPage ? 'Saving...' : 'Save Page'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SEO EDITOR MODAL */}
      {editingSeo && (
        <div className="mm-modal-backdrop" role="dialog" aria-modal="true" aria-label="SEO Editor">
          <form className="mm-modal" onSubmit={handleSaveSeo}>
            <div className="mm-admin-row" style={{ marginBottom: '1rem' }}>
              <div>
                <h2 style={{ margin: 0 }}>Edit Page SEO</h2>
                <code style={{ color: '#c9a45c' }}>{editingSeo.path}</code>
              </div>
              <button className="mm-btn mm-btn--secondary" type="button" onClick={() => setEditingSeo(null)}>
                Close
              </button>
            </div>

            <div className="mm-admin-grid">
              <div className="mm-field">
                <label>
                  <span>SEO Title *</span>
                  <span className={`mm-char-hint ${editingSeo.title.length > 60 ? 'is-warn' : ''}`}>
                    {editingSeo.title.length}/60
                  </span>
                </label>
                <input
                  className="mm-input"
                  value={editingSeo.title}
                  onChange={(e) => setEditingSeo({ ...editingSeo, title: e.target.value })}
                  required
                />
              </div>
              <div className="mm-field">
                <label>Robots</label>
                <input
                  className="mm-input"
                  value={editingSeo.robots}
                  onChange={(e) => setEditingSeo({ ...editingSeo, robots: e.target.value })}
                />
              </div>
            </div>

            <div className="mm-field">
              <label>
                <span>Meta Description</span>
                <span className={`mm-char-hint ${editingSeo.description.length > 160 ? 'is-warn' : ''}`}>
                  {editingSeo.description.length}/160
                </span>
              </label>
              <textarea
                className="mm-textarea"
                rows={2}
                value={editingSeo.description}
                onChange={(e) => setEditingSeo({ ...editingSeo, description: e.target.value })}
              />
            </div>

            <div className="mm-admin-grid">
              <div className="mm-field">
                <label>Canonical URL</label>
                <input
                  className="mm-input"
                  value={editingSeo.canonical}
                  onChange={(e) => setEditingSeo({ ...editingSeo, canonical: e.target.value })}
                />
              </div>
              <div className="mm-field">
                <label>Sitemap Lastmod (YYYY-MM-DD)</label>
                <input
                  className="mm-input"
                  value={editingSeo.lastmod}
                  onChange={(e) => setEditingSeo({ ...editingSeo, lastmod: e.target.value })}
                />
              </div>
              <div className="mm-field">
                <label>OG Title</label>
                <input
                  className="mm-input"
                  value={editingSeo.ogTitle}
                  onChange={(e) => setEditingSeo({ ...editingSeo, ogTitle: e.target.value })}
                />
              </div>
              <div className="mm-field">
                <label>OG Image</label>
                <OgImageUploadControl
                  value={editingSeo.ogImage}
                  uploading={uploadingOgImage}
                  onChange={(next) => setEditingSeo({ ...editingSeo, ogImage: next })}
                  onUploadFile={(file) =>
                    void handleOgImageUpload(file, (url) =>
                      setEditingSeo((prev) =>
                        prev
                          ? { ...prev, ogImage: url, twitterImage: prev.twitterImage || url }
                          : prev
                      )
                    )
                  }
                />
              </div>
              <div className="mm-field">
                <label>Twitter Title</label>
                <input
                  className="mm-input"
                  value={editingSeo.twitterTitle}
                  onChange={(e) => setEditingSeo({ ...editingSeo, twitterTitle: e.target.value })}
                />
              </div>
              <div className="mm-field">
                <label>Twitter Image</label>
                <input
                  className="mm-input"
                  value={editingSeo.twitterImage}
                  onChange={(e) => setEditingSeo({ ...editingSeo, twitterImage: e.target.value })}
                />
              </div>
            </div>

            <div className="mm-field">
              <label>
                <span>JSON-LD Structured Data</span>
                <button
                  type="button"
                  className="mm-btn mm-btn--secondary mm-btn--sm"
                  onClick={() => {
                    try {
                      const formatted = JSON.stringify(JSON.parse(editingSeo.jsonLdRaw || '[]'), null, 2);
                      setEditingSeo({ ...editingSeo, jsonLdRaw: formatted });
                    } catch {
                      void showErrorAlert('Invalid JSON', 'Cannot format invalid JSON-LD.');
                    }
                  }}
                >
                  Format JSON
                </button>
              </label>
              <textarea
                className="mm-textarea mm-textarea--code"
                rows={7}
                value={editingSeo.jsonLdRaw}
                onChange={(e) => setEditingSeo({ ...editingSeo, jsonLdRaw: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
              <button className="mm-btn mm-btn--secondary" type="button" onClick={() => setEditingSeo(null)}>
                Cancel
              </button>
              <button className="mm-btn mm-btn--primary" type="submit" disabled={savingSeo}>
                {savingSeo ? 'Saving...' : 'Save SEO Metadata'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SUBMISSION DETAILS MODAL */}
      {selectedSubmission && (
        <div className="mm-modal-backdrop" role="dialog" aria-modal="true" aria-label="Submission Details">
          <div className="mm-modal" style={{ maxWidth: '640px' }}>
            <div className="mm-admin-row" style={{ marginBottom: '1rem' }}>
              <h2 style={{ margin: 0 }}>Submission #{selectedSubmission.id}</h2>
              <button className="mm-btn mm-btn--secondary" type="button" onClick={() => setSelectedSubmission(null)}>
                Close
              </button>
            </div>
            <div className="mm-table-wrap">
              <table className="mm-table">
                <tbody>
                  <tr>
                    <th>Category</th>
                    <td>{selectedSubmission.category}</td>
                  </tr>
                  <tr>
                    <th>Source Page</th>
                    <td>{selectedSubmission.page_path}</td>
                  </tr>
                  <tr>
                    <th>Name</th>
                    <td>{selectedSubmission.full_name}</td>
                  </tr>
                  <tr>
                    <th>Email</th>
                    <td>{selectedSubmission.email}</td>
                  </tr>
                  <tr>
                    <th>Phone</th>
                    <td>{selectedSubmission.phone || '—'}</td>
                  </tr>
                  <tr>
                    <th>Date / Time</th>
                    <td>
                      {selectedSubmission.booking_date || selectedSubmission.event_date || '—'}{' '}
                      {selectedSubmission.booking_time || selectedSubmission.event_time || ''}
                    </td>
                  </tr>
                  <tr>
                    <th>Guests / Offer</th>
                    <td>
                      {selectedSubmission.guests || '—'}
                      {selectedSubmission.offer_code ? ` · Code: ${selectedSubmission.offer_code}` : ''}
                      {selectedSubmission.order_total ? ` · Total: $${selectedSubmission.order_total}` : ''}
                    </td>
                  </tr>
                  <tr>
                    <th>Message</th>
                    <td style={{ whiteSpace: 'pre-wrap' }}>{selectedSubmission.message || '—'}</td>
                  </tr>
                  <tr>
                    <th>Email Delivery</th>
                    <td>
                      {selectedSubmission.email_sent ? 'Sent' : `Failed / Pending (${selectedSubmission.email_error || 'N/A'})`}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
