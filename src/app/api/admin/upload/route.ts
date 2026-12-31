import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/admin-auth';

const ALLOWED_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif']);

const MIME_TO_EXT: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif'
};

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, error: 'No image file provided.' }, { status: 400 });
    }

    const rawExt = path.extname(file.name).toLowerCase();
    const ext = rawExt && ALLOWED_EXTS.has(rawExt) ? rawExt : MIME_TO_EXT[file.type] || '';
    if (!ext || !ALLOWED_EXTS.has(ext)) {
      return NextResponse.json(
        { ok: false, error: 'Unsupported file type. Allowed: PNG, JPG, JPEG, WEBP, GIF, AVIF.' },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;

    // Store in data/uploads (dynamically served at runtime even after next build)
    // and keep a copy in public/assets/uploads for static server parity.
    const dataUploadDir = path.join(process.cwd(), 'data', 'uploads', 'blog');
    const publicUploadDir = path.join(process.cwd(), 'public', 'assets', 'uploads', 'blog');
    await Promise.all([
      fs.mkdir(dataUploadDir, { recursive: true }),
      fs.mkdir(publicUploadDir, { recursive: true })
    ]);
    await Promise.all([
      fs.writeFile(path.join(dataUploadDir, safeName), bytes),
      fs.writeFile(path.join(publicUploadDir, safeName), bytes)
    ]);

    return NextResponse.json({
      ok: true,
      url: `/uploads/blog/${safeName}`
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Upload failed.' },
      { status: 500 }
    );
  }
}
