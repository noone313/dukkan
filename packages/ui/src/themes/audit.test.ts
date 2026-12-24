import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync, type Dirent } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEME_IDS } from '@dukkan/shared';

// Resolve from this file so the guard works from any package cwd.
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');

const ARABIC_RE = /[\u0600-\u06FF]/;

const EXCLUDE_EXACT = new Set([
  'use client', 'use server',
  'next/link', 'next/navigation', 'react', 'lucide-react', 'clsx', 'tailwind-merge',
  'POST', 'GET', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD',
  'Content-Type', 'application/json', 'no-store',
  'button', 'submit', 'checkbox', 'text', 'email', 'password', 'number', 'tel',
  'ltr', 'rtl', 'auto',
  'true', 'false', 'null', 'undefined',
  'VISA', 'MC', 'COD',
  'ar', 'en', 'ar-IQ', 'en-US', 'ar-IQ-u-nu-latn',
  'login', 'register', 'orders', 'addresses', 'profile',
  'failed', 'error', 'success',
  'dukkan:cart', 'dukkan:open-cart',
  'S',
]);

const EXCLUDE_PREFIXES = [
  'var(--', 'color-mix(', 'size-', 'text-', 'bg-', 'border-', 'rounded-',
  'font-', 'mt-', 'mb-', 'ml-', 'mr-', 'p-', 'px-', 'py-', 'm-', 'gap-',
  'inset-', 'bottom-', 'top-', 'start-', 'end-', 'left-', 'right-',
  'w-', 'h-', 'min-w-', 'max-w-', 'min-h-', 'max-h-',
  'flex-', 'grid-cols-', 'data-', 'aria-',
  'dir=', 'type=', 'name=', 'placeholder=', 'cache:',
  'method:', 'headers:', 'body:', 'cache:', 'mode:',
  'src=', 'href=', 'alt=', 'className=', 'class=',
  'onClick=', 'onChange=', 'onSubmit=', 'onFocus=', 'onKey=',
  'disabled=', 'readonly=', 'required=', 'aria-label=',
  '/api/', '/demo/', '/uploads/',
  't(', 't)',
];

const EXCLUDE_SUFFIXES = ['px', 'rem', 'em', '%', 'ms', 's', 'vw', 'vh'];

// No theme is exempt: every THEME_IDS folder and the shared store components must be clean.
const EXCEPTION_DIRS: string[] = [];
// Theme picker metadata (meta.ts) is dashboard chrome, not storefront copy.
const EXCLUDED_FILES = ['meta.ts', 'audit.test.ts'];

function isExcluded(str: string): boolean {
  if (EXCLUDE_EXACT.has(str)) return true;
  for (const prefix of EXCLUDE_PREFIXES) {
    if (str.startsWith(prefix)) return true;
  }
  for (const suffix of EXCLUDE_SUFFIXES) {
    if (str.endsWith(suffix) && str.length > 1 && !isNaN(Number(str.slice(0, -suffix.length)))) return true;
  }
  if (/^\d+(\.\d+)?$/.test(str)) return true;
  if (/^[^\w\s]{1,3}$/.test(str)) return true;
  if (/^(div|span|section|article|header|footer|nav|main|ul|ol|li|a|p|h[1-6]|button|input|form|label|dl|dt|dd)$/i.test(str)) return true;
  return false;
}

// Strings that are clearly identifiers, keys, class tokens or asset paths — never UI copy.
function isCodeLike(str: string): boolean {
  const t = str.trim();
  if (!t.includes(' ') && !ARABIC_RE.test(t)) return true;
  if (/^[a-z][a-zA-Z0-9]*(\.[a-zA-Z0-9]+)+$/.test(t)) return true;
  if (/^[a-z0-9-]+(\s+[a-z0-9:_[\]()/.,%-]+)+$/.test(t) && !ARABIC_RE.test(t)) return true;
  if (/^(https?:|\/|\.\/|@)/.test(t)) return true;
  if (/^[a-z_]+(\.[a-z0-9_]+)+$/.test(t)) return true;
  return false;
}

function looksLikeUIText(str: string): boolean {
  const trimmed = str.trim();
  if (trimmed.length < 2) return false;
  if (ARABIC_RE.test(trimmed)) return true;
  if (/^[A-Z][A-Za-z\s\-'.,!?/:]{2,}$/.test(trimmed)) return true;
  return false;
}

function listFiles(dir: string): string[] {
  let entries: Dirent[];
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFiles(fullPath));
    } else if (entry.isFile() && (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts'))) {
      if (EXCLUDED_FILES.some((name) => entry.name === name || entry.name.endsWith(`.${name}`))) continue;
      files.push(fullPath);
    }
  }
  return files;
}

const ROOTS = ['packages/ui/src/themes', 'apps/web/src/components/store'];

interface Finding {
  file: string;
  line: number;
  column: number;
  value: string;
  context: string;
}

function scanFiles(): { findings: Finding[]; oldPattern: string[] } {
  const findings: Finding[] = [];
  const oldPattern: string[] = [];

  for (const root of ROOTS) {
    const files = listFiles(join(REPO_ROOT, root)).sort();
    for (const file of files) {
      let content: string;
      try {
        content = readFileSync(file, 'utf-8');
      } catch {
        continue;
      }
      const lines = content.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i] ?? '';
        if (/^\s*(import|\/\/|\*|\/\*)/.test(line)) continue;

        const re = /(['"`])((?:\\.|(?!\1).)*?)\1/g;
        let match: RegExpExecArray | null;
        while ((match = re.exec(line)) !== null) {
          const value = match[2] ?? '';
          const before = line.slice(0, match.index);
          // Catalog keys passed to t(...) or object keys are never UI copy.
          if (/\bt\(\s*$/.test(before)) continue;
          if (/key\s*[:=]\s*$/.test(before)) continue;
          // Class/attribute string contexts on this line.
          if (/\b(className|class|clsx|cx|cn)\s*[=(]/.test(before) && !/>/.test(before)) continue;
          if (/=\s*$/.test(before) && /\b(className|class|data-testid|data-theme|aria-hidden|role|id|for|htmlFor)\s*=\s*$/.test(before)) continue;
          if (isExcluded(value)) continue;
          if (isCodeLike(value)) continue;
          if (!looksLikeUIText(value)) continue;
          if (/^[A-Za-z0-9_-]+$/.test(value)) continue;

          findings.push({
            file: file.slice(REPO_ROOT.length + 1),
            line: i + 1,
            column: (match.index ?? 0) + 1,
            value,
            context: line.trim().slice(0, 120),
          });
        }

        // Old inline translation patterns.
        if (/\bt\(\s*locale\s*,/.test(line) || /^const t\s*=\s*\([^)]*locale/.test(line)) {
          oldPattern.push(`${file.slice(REPO_ROOT.length + 1)}:${i + 1}`);
        }
      }
    }
  }

  return { findings, oldPattern };
}

describe('storefront hardcoded strings guard', () => {
  it('لا توجد نصوص صلبة في الملفات المحوّلة إلى كتالوج (كل THEME_IDS والمكوّنات المشتركة)', () => {
    expect(EXCEPTION_DIRS).toEqual([]);
    for (const id of THEME_IDS) {
      const dir = join(REPO_ROOT, 'packages/ui/src/themes', id);
      expect(existsSync(dir), `missing theme folder for ${id}`).toBe(true);
      expect(listFiles(dir).length, `no files to scan for ${id}`).toBeGreaterThan(0);
    }

    const { findings } = scanFiles();
    const seen = new Set<string>();
    const unique = findings.filter((f) => {
      const id = `${f.file}:${f.line}:${f.value}`;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });

    if (unique.length > 0) {
      const lines = unique.map((f) => `  ${f.file}:${f.line}:${f.column} — "${f.value}" (${f.context})`);
      throw new Error(
        `\n🚨 وُجدت ${unique.length} نص صلب في ملفات يجب أن تكون خالية من النصوص الصلبة:\n${lines.join('\n')}\n`,
      );
    }

    expect(unique).toHaveLength(0);
  });

  it('لا تبقى أنماط الترجمة القديمة t(locale, ...) في أي ملف', () => {
    const { oldPattern } = scanFiles();
    if (oldPattern.length > 0) {
      throw new Error(
        `\n🚨 يُوجد ${oldPattern.length} موضع يستخدم النمط القديم t(locale, 'ar', 'en'):\n${oldPattern.map((f) => `  ${f}`).join('\n')}\n`,
      );
    }
    expect(oldPattern).toHaveLength(0);
  });
});
