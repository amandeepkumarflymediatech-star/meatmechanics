import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const MIME_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml'
};

function resolveSafeFilePath(baseDir: string, segments: string[]): string | null {
  const root = path.resolve(baseDir);
  const candidate = path.resolve(root, ...segments);
  if (candidate === root || !candidate.startsWith(root + path.sep)) {
    return null;
  }
  return candidate;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path: segments } = await params;
    if (!Array.isArray(segments) || segments.length === 0) {
      return new NextResponse('Not Found', { status: 404 });
    }

    const searchDirs = [
      path.join(process.cwd(), 'data', 'uploads'),
      path.join(process.cwd(), 'public', 'assets', 'uploads')
    ];

    let foundPath: string | null = null;
    for (const dir of searchDirs) {
      const candidate = resolveSafeFilePath(dir, segments);
      if (candidate && existsSync(candidate)) {
        foundPath = candidate;
        break;
      }
    }

    if (!foundPath) {
      return new NextResponse('Not Found', { status: 404 });
    }

    const ext = path.extname(foundPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const fileBuffer = await fs.readFile(foundPath);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(fileBuffer.length),
        'Cache-Control': 'public, max-age=31536000, stale-while-revalidate=86400'
      }
    });
  } catch (err) {
    console.error('[uploads] Error serving uploaded file:', err);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
