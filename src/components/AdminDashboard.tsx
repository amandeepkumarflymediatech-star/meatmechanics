'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { BlogCard } from '@/lib/site-data';
import type { GlobalScriptsSettings } from '@/lib/settings-repo';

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
  guests: string | null;
  message: string | null;
  email_sent: number;
  created_at: string;
}

interface AdminDashboardProps {
  username: string;
  usingDefaultPassword: boolean;
  dbConfigured: boolean;
  initialPosts: BlogCard[];
  initialPages: PageSeoListItem[];
  initialScripts: GlobalScriptsSettings;
}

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

export function AdminDashboard({
  username,
  usingDefaultPassword,
  dbConfigured,
  initialPosts,
  initialPages,
  initialScripts
}: AdminDashboardProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'blogs' | 'seo' | 'scripts' | 'submissions'>('blogs');
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Blogs state
  const [posts, setPosts] = useState<BlogCard[]>(initialPosts);
  const [blogSearch, setBlogSearch] = useState('');
  const [editingBlog, setEditingBlog] = useState<typeof EMPTY_BLOG_FORM | null>(null);
  const [isNewBlog, setIsNewBlog] = useState(true);
  const [savingBlog, setSavingBlog] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // SEO state
  const [pages, setPages] = useState<PageSeoListItem[]>(initialPages);
  const [seoSearch, setSeoSearch] = useState('');
  const [seoFilter, setSeoFilter] = useState<'all' | 'core' | 'blogs'>('all');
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
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);

  const handleLogout = async () => {
    await fetch('/api/admin/logout/', { method: 'POST' });
    router.push('/admin/login/');
    router.refresh();
  };

  const refreshBlogsAndPages = async () => {
    const [bRes, pRes] = await Promise.all([fetch('/api/admin/blogs/'), fetch('/api/admin/seo/')]);
    const bJson = await bRes.json();
    const pJson = await pRes.json();
    if (bJson.ok) setPosts(bJson.posts);
    if (pJson.ok) setPages(pJson.pages);
  };

  const openNewBlogModal = () => {
    const today = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
    setIsNewBlog(true);
    setEditingBlog({ ...EMPTY_BLOG_FORM, dateLabel: today });
  };

  const openEditBlogModal = async (href: string) => {
    setStatusMsg(null);
    const key = href.replace(/^\/+|\/+$/g, '').split('/').join('__');
    const res = await fetch(`/api/admin/blogs/${encodeURIComponent(key)}/`);
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setStatusMsg({ type: 'err', text: data.error || 'Could not load blog post.' });
      return;
    }
    const p = data.post;
    setIsNewBlog(false);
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
  };

  const handleImageUpload = async (file: File) => {
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload/', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setStatusMsg({ type: 'err', text: data.error || 'Upload failed.' });
        return;
      }
      setEditingBlog((prev) => (prev ? { ...prev, image: data.url, ogImage: prev.ogImage || data.url } : prev));
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBlog) return;
    setSavingBlog(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/blogs/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingBlog)
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setStatusMsg({ type: 'err', text: data.error || 'Failed to save blog post.' });
        return;
      }
      await refreshBlogsAndPages();
      setEditingBlog(null);
      setStatusMsg({ type: 'ok', text: `Saved blog post: ${data.href}` });
    } finally {
      setSavingBlog(false);
    }
  };

  const handleDeleteBlog = async (href: string) => {
    if (!window.confirm(`Delete blog post ${href}?`)) return;
    const key = href.replace(/^\/+|\/+$/g, '').split('/').join('__');
    const res = await fetch(`/api/admin/blogs/${encodeURIComponent(key)}/`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setStatusMsg({ type: 'err', text: data.error || 'Failed to delete blog post.' });
      return;
    }
    await refreshBlogsAndPages();
    setStatusMsg({ type: 'ok', text: `Deleted ${href}` });
  };

  const openEditSeoModal = async (fileKey: string) => {
    setStatusMsg(null);
    const res = await fetch(`/api/admin/seo/?fileKey=${encodeURIComponent(fileKey)}`);
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setStatusMsg({ type: 'err', text: data.error || 'Failed to load SEO record.' });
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
  };

  const handleSaveSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSeo) return;
    setSavingSeo(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/seo/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingSeo)
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setStatusMsg({ type: 'err', text: data.error || 'Failed to save SEO.' });
        return;
      }
      await refreshBlogsAndPages();
      setEditingSeo(null);
      setStatusMsg({ type: 'ok', text: `Updated SEO metadata for ${data.path}` });
    } finally {
      setSavingSeo(false);
    }
  };

  const handleSaveScripts = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingScripts(true);
    setStatusMsg(null);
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
        setStatusMsg({ type: 'err', text: data.error || 'Failed to save global scripts.' });
        return;
      }
      setStatusMsg({
        type: 'ok',
        text: 'Global header and footer scripts saved and applied across the website.'
      });
    } finally {
      setSavingScripts(false);
    }
  };

  const loadSubmissions = async () => {
    setLoadingSubmissions(true);
    try {
      const res = await fetch('/api/admin/submissions/');
      const data = await res.json();
      if (data.ok) setSubmissions(data.rows || []);
    } finally {
      setLoadingSubmissions(false);
    }
  };

  const filteredPosts = posts.filter((p) => {
    const q = blogSearch.trim().toLowerCase();
    if (!q) return true;
    return p.title.toLowerCase().includes(q) || p.href.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
  });

  const filteredPages = pages.filter((p) => {
    if (seoFilter === 'core' && p.isBlogPost) return false;
    if (seoFilter === 'blogs' && !p.isBlogPost) return false;
    const q = seoSearch.trim().toLowerCase();
    if (!q) return true;
    return p.path.toLowerCase().includes(q) || p.title.toLowerCase().includes(q);
  });

  return (
    <>
      <header className="mm-admin-topbar">
        <div className="mm-admin-brand">
          <img src="/assets/images/imgi_12_Meat-Mechanics-Main-Logo-1980x935.png" alt="Meat Mechanics" />
          <div>
            <h1>Meat Mechanics CMS</h1>
            <span>Signed in as {username}</span>
          </div>
        </div>
        <div className="mm-admin-actions">
          <Link className="mm-btn mm-btn--secondary" href="/" target="_blank">
            View Live Site ↗
          </Link>
          <button className="mm-btn mm-btn--secondary" type="button" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </header>

      <div className="mm-admin-container">
        {usingDefaultPassword && (
          <div className="mm-admin-banner">
            <strong>Security notice:</strong> Using fallback dev password. Set <code>ADMIN_USERNAME</code>,{' '}
            <code>ADMIN_PASSWORD</code>, and <code>ADMIN_SESSION_SECRET</code> in <code>.env.local</code> before deploying.
          </div>
        )}

        {!dbConfigured && (
          <div className="mm-admin-banner">
            <strong>File storage mode:</strong> MySQL env vars are not set yet, so changes save to{' '}
            <code>src/data/</code> JSON files. Add <code>MYSQL_*</code> in <code>.env.local</code> and run{' '}
            <code>npm run db:seed</code> to sync with MySQL.
          </div>
        )}

        {statusMsg && (
          <div className={statusMsg.type === 'ok' ? 'mm-status-ok' : 'mm-status-err'}>{statusMsg.text}</div>
        )}

        <nav className="mm-admin-tabs" aria-label="Admin sections">
          <button
            type="button"
            className={`mm-admin-tab ${activeTab === 'blogs' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('blogs')}
          >
            Blog Posts ({posts.length})
          </button>
          <button
            type="button"
            className={`mm-admin-tab ${activeTab === 'seo' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('seo')}
          >
            Dynamic SEO ({pages.length} Pages)
          </button>
          <button
            type="button"
            className={`mm-admin-tab ${activeTab === 'scripts' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('scripts')}
          >
            Global Header &amp; Footer Scripts
          </button>
          <button
            type="button"
            className={`mm-admin-tab ${activeTab === 'submissions' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveTab('submissions');
              if (submissions === null) loadSubmissions();
            }}
          >
            Bookings &amp; Contact Submissions
          </button>
        </nav>

        {/* TAB 1: BLOG POSTS */}
        {activeTab === 'blogs' && (
          <div className="mm-admin-card">
            <div className="mm-admin-row" style={{ marginBottom: '1rem' }}>
              <input
                className="mm-input"
                type="search"
                placeholder="Search blog posts by title, slug, or category..."
                value={blogSearch}
                onChange={(e) => setBlogSearch(e.target.value)}
                style={{ maxWidth: '420px' }}
              />
              <button className="mm-btn mm-btn--primary" type="button" onClick={openNewBlogModal}>
                + Add Blog Post
              </button>
            </div>

            <div className="mm-table-wrap">
              <table className="mm-table">
                <thead>
                  <tr>
                    <th>Title &amp; URL</th>
                    <th>Category</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPosts.slice(0, 60).map((post) => (
                    <tr key={post.href}>
                      <td>
                        <strong>{post.title}</strong>
                        <div style={{ fontSize: '0.78rem', color: '#9eb3b3' }}>{post.href}</div>
                      </td>
                      <td>
                        <span className="mm-badge">{post.category || 'Journal'}</span>
                      </td>
                      <td>{post.date}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.45rem' }}>
                          <button
                            className="mm-btn mm-btn--secondary"
                            type="button"
                            onClick={() => openEditBlogModal(post.href)}
                          >
                            Edit
                          </button>
                          <Link className="mm-btn mm-btn--secondary" href={post.href} target="_blank">
                            View
                          </Link>
                          <button
                            className="mm-btn mm-btn--danger"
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
              {filteredPosts.length > 60 && (
                <p style={{ fontSize: '0.8rem', color: '#9eb3b3', marginTop: '0.75rem' }}>
                  Showing first 60 of {filteredPosts.length} posts. Use search to narrow down.
                </p>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: DYNAMIC SEO */}
        {activeTab === 'seo' && (
          <div className="mm-admin-card">
            <div className="mm-admin-row" style={{ marginBottom: '1rem' }}>
              <input
                className="mm-input"
                type="search"
                placeholder="Search pages by path (/restaurant/) or title..."
                value={seoSearch}
                onChange={(e) => setSeoSearch(e.target.value)}
                style={{ maxWidth: '420px' }}
              />
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className={`mm-btn ${seoFilter === 'all' ? 'mm-btn--primary' : 'mm-btn--secondary'}`}
                  onClick={() => setSeoFilter('all')}
                >
                  All
                </button>
                <button
                  type="button"
                  className={`mm-btn ${seoFilter === 'core' ? 'mm-btn--primary' : 'mm-btn--secondary'}`}
                  onClick={() => setSeoFilter('core')}
                >
                  Core &amp; Location Pages
                </button>
                <button
                  type="button"
                  className={`mm-btn ${seoFilter === 'blogs' ? 'mm-btn--primary' : 'mm-btn--secondary'}`}
                  onClick={() => setSeoFilter('blogs')}
                >
                  Blog Posts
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
                  {filteredPages.slice(0, 80).map((page) => (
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
                          className="mm-btn mm-btn--secondary"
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
              {filteredPages.length > 80 && (
                <p style={{ fontSize: '0.8rem', color: '#9eb3b3', marginTop: '0.75rem' }}>
                  Showing first 80 of {filteredPages.length} pages. Use search to find any specific URL.
                </p>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: GLOBAL HEADER & FOOTER SCRIPTS */}
        {activeTab === 'scripts' && (
          <form className="mm-admin-card" onSubmit={handleSaveScripts}>
            <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Global Header &amp; Footer Scripts</h2>
            <p style={{ color: '#9eb3b3', fontSize: '0.875rem', marginBottom: '1.25rem' }}>
              Paste global <code>&lt;meta&gt;</code>, <code>&lt;link&gt;</code>, <code>&lt;style&gt;</code>,{' '}
              <code>&lt;script&gt;</code>, or <code>&lt;noscript&gt;</code> tags (Google Tag Manager, GA4, Meta Pixel,
              Search Console verification, chat widgets). Applied to all public website pages, isolated from{' '}
              <code>/admin/</code>.
            </p>

            <div className="mm-field">
              <label htmlFor="global-head-scripts">Global Header Scripts (&lt;head&gt;)</label>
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
              <label htmlFor="global-footer-scripts">Global Footer Scripts (before &lt;/body&gt;)</label>
              <textarea
                id="global-footer-scripts"
                className="mm-textarea mm-textarea--code"
                rows={10}
                value={footerScripts}
                onChange={(e) => setFooterScripts(e.target.value)}
                placeholder="<!-- Paste <script>, <noscript>, or widget snippets for the footer -->"
              />
            </div>

            <button className="mm-btn mm-btn--primary" type="submit" disabled={savingScripts}>
              {savingScripts ? 'Saving Scripts...' : 'Save Global Scripts'}
            </button>
          </form>
        )}

        {/* TAB 4: SUBMISSIONS */}
        {activeTab === 'submissions' && (
          <div className="mm-admin-card">
            <div className="mm-admin-row" style={{ marginBottom: '1rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Recent Bookings &amp; Contact Submissions</h2>
              <button className="mm-btn mm-btn--secondary" type="button" onClick={loadSubmissions}>
                Refresh
              </button>
            </div>
            {!dbConfigured ? (
              <p style={{ color: '#9eb3b3' }}>
                Configure MySQL in <code>.env.local</code> and run <code>npm run db:seed</code> to store and view form
                submissions here.
              </p>
            ) : loadingSubmissions ? (
              <p>Loading submissions...</p>
            ) : !submissions || submissions.length === 0 ? (
              <p style={{ color: '#9eb3b3' }}>No form submissions recorded yet.</p>
            ) : (
              <div className="mm-table-wrap">
                <table className="mm-table">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Name &amp; Contact</th>
                      <th>Details</th>
                      <th>Email Sent</th>
                      <th>Submitted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {submissions.map((s) => (
                      <tr key={s.id}>
                        <td>
                          <span className="mm-badge">{s.category}</span>
                          <div style={{ fontSize: '0.75rem', color: '#9eb3b3', marginTop: '0.25rem' }}>{s.page_path}</div>
                        </td>
                        <td>
                          <strong>{s.full_name}</strong>
                          <div>{s.email}</div>
                          {s.phone && <div>{s.phone}</div>}
                        </td>
                        <td>
                          {(s.booking_date || s.event_date) && (
                            <div>Date: {s.booking_date || s.event_date} {s.booking_time || ''}</div>
                          )}
                          {s.guests && <div>Guests: {s.guests}</div>}
                          {s.message && <div style={{ maxWidth: '320px', color: '#cbd5e1' }}>{s.message}</div>}
                        </td>
                        <td>{s.email_sent ? 'Yes' : 'No'}</td>
                        <td>{new Date(s.created_at).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* BLOG EDITOR MODAL */}
      {editingBlog && (
        <div className="mm-modal-backdrop" role="dialog" aria-modal="true" aria-label="Blog Editor">
          <form className="mm-modal" onSubmit={handleSaveBlog}>
            <div className="mm-admin-row" style={{ marginBottom: '1rem' }}>
              <h2 style={{ margin: 0 }}>{isNewBlog ? 'Add New Blog Post' : 'Edit Blog Post'}</h2>
              <button className="mm-btn mm-btn--secondary" type="button" onClick={() => setEditingBlog(null)}>
                Close
              </button>
            </div>

            <div className="mm-admin-grid">
              <div className="mm-field">
                <label>Article Title *</label>
                <input
                  className="mm-input"
                  value={editingBlog.title}
                  onChange={(e) => {
                    const title = e.target.value;
                    setEditingBlog((prev) =>
                      prev
                        ? {
                            ...prev,
                            title,
                            slug: isNewBlog && !prev.slug ? title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : prev.slug
                          }
                        : prev
                    );
                  }}
                  required
                />
              </div>

              <div className="mm-field">
                <label>URL Slug *</label>
                <input
                  className="mm-input"
                  value={editingBlog.slug}
                  onChange={(e) => setEditingBlog({ ...editingBlog, slug: e.target.value })}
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
                    placeholder="Dec 5, 2026"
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

            <div className="mm-admin-grid">
              <div className="mm-field">
                <label>Featured Image URL</label>
                <input
                  className="mm-input"
                  value={editingBlog.image}
                  onChange={(e) => setEditingBlog({ ...editingBlog, image: e.target.value })}
                  placeholder="/assets/uploads/blog/..."
                />
              </div>
              <div className="mm-field">
                <label>Or Upload Image</label>
                <input
                  className="mm-input"
                  type="file"
                  accept="image/*"
                  disabled={uploadingImage}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleImageUpload(f);
                  }}
                />
              </div>
            </div>

            <div className="mm-field">
              <label>Short Excerpt</label>
              <textarea
                className="mm-textarea"
                rows={2}
                value={editingBlog.excerpt}
                onChange={(e) => setEditingBlog({ ...editingBlog, excerpt: e.target.value })}
              />
            </div>

            <div className="mm-field">
              <label>Article Content (HTML) *</label>
              <textarea
                className="mm-textarea mm-textarea--code"
                rows={8}
                value={editingBlog.contentHtml}
                onChange={(e) => setEditingBlog({ ...editingBlog, contentHtml: e.target.value })}
                required
              />
            </div>

            <hr style={{ borderColor: 'rgba(255,255,255,0.1)', margin: '1rem 0' }} />
            <h3 style={{ marginTop: 0, fontSize: '1rem', color: '#c9a45c' }}>SEO Metadata &amp; Schema</h3>

            <div className="mm-admin-grid">
              <div className="mm-field">
                <label>SEO Title</label>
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
              <label>Meta Description</label>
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
                <input
                  className="mm-input"
                  value={editingBlog.ogImage}
                  onChange={(e) => setEditingBlog({ ...editingBlog, ogImage: e.target.value })}
                />
              </div>
            </div>

            <div className="mm-field">
              <label>JSON-LD Structured Data (Optional JSON)</label>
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
                {savingBlog ? 'Saving...' : 'Save Blog Post'}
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
                <label>SEO Title *</label>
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
              <label>Meta Description</label>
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
                <input
                  className="mm-input"
                  value={editingSeo.ogImage}
                  onChange={(e) => setEditingSeo({ ...editingSeo, ogImage: e.target.value })}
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
              <label>JSON-LD Structured Data</label>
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
    </>
  );
}
