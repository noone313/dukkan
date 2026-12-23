import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, type Dirent } from 'node:fs';
import { join } from 'node:path';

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

// Themes still using t(locale, 'ar', 'en') ternary — exempt until converted.
const EXCEPTION_DIRS = [
  'packages/ui/src/themes/boutique',
  'packages/ui/src/themes/food',
  'packages/ui/src/themes/gallery',
  'packages/ui/src/themes/journal',
  'packages/ui/src/themes/mall',
  'packages/ui/src/themes/minimal',
  'packages/ui/src/themes/mono',
  'packages/ui/src/themes/oasis',
  'packages/ui/src/themes/souq',
  'packages/ui/src/themes/street',
  'packages/ui/src/themes/market',
];
// Already converted to catalog keys — must stay clean.
const REQUIRED_CLEAN_FILES = [
  'packages/ui/src/themes/shared.tsx',
];

function isExceptionFile(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, '/');
  return EXCEPTION_DIRS.some((d) => normalized.includes(d.replace(/\\/g, '/')));
}

function isRequiredClean(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, '/');
  return REQUIRED_CLEAN_FILES.some((f) => normalized.endsWith(f.replace(/\\/g, '/')));
}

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

function looksLikeUIText(str: string): boolean {
  const trimmed = str.trim();
  if (trimmed.length < 2) return false;
  if (isExcluded(trimmed)) return false;
  if (ARABIC_RE.test(trimmed)) return true;
  if (/^[A-Za-z][A-Za-z\s\-'.,!?/:]{2,}$/.test(trimmed)) return true;
  return false;
}

function extractStringLiterals(line: string): { value: string; start: number }[] {
  const results: { value: string; start: number }[] = [];
  const re = /(['"])((?:\\.|(?!\1).)*?)\1/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(line)) !== null) {
    results.push({ value: match[2] ?? '', start: match.index });
  }
  return results;
}

function listTsxFiles(dir: string): string[] {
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
      files.push(...listTsxFiles(fullPath));
    } else if (entry.isFile() && (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts'))) {
      files.push(fullPath);
    }
  }
  return files;
}

interface Finding {
  file: string;
  line: number;
  column: number;
  value: string;
  context: string;
}

function scanFiles(): Finding[] {
  const roots = [
    'packages/ui/src/themes',
    'apps/web/src/components/store',
  ];

  const findings: Finding[] = [];

  for (const root of roots) {
    const files = listTsxFiles(root).sort();
    for (const file of files) {
      let content: string;
      try {
        content = readFileSync(file, 'utf-8');
      } catch {
        continue;
      }

      const exception = isExceptionFile(file);
      const requiredClean = isRequiredClean(file);

      // Exception files are allowed to have hardcoded strings until converted.
      if (exception) continue;

      const lines = content.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i] ?? '';

        if (/^\s*import\s/.test(line)) continue;

        const literals = extractStringLiterals(line);
        for (const lit of literals) {
          if (isExcluded(lit.value)) continue;
          if (!looksLikeUIText(lit.value)) continue;

          findings.push({
            file,
            line: i + 1,
            column: lit.start + 1,
            value: lit.value,
            context: line.trim().slice(0, 120),
          });
        }
      }
    }
  }

  return findings;
}

describe('storefront hardcoded strings guard', () => {
  it('لا توجد نصوص صلبة في الملفات المحوّلة إلى كتالوج (shared, meridian, store components)', () => {
    const findings = scanFiles();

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

  it('لا تبقى أزرار t(locale, ...) في ملفات غير معفاة', () => {
    const roots = [
      'packages/ui/src/themes',
      'apps/web/src/components/store',
    ];

    const violations: string[] = [];

    for (const root of roots) {
      const files = listTsxFiles(root).sort();
      for (const file of files) {
        if (isExceptionFile(file)) continue;
        let content: string;
        try {
          content = readFileSync(file, 'utf-8');
        } catch {
          continue;
        }
        if (/const t\s*=\s*\([^)]*locale[^)]*\)[\s\S]*?locale === 'ar'/m.test(content) || /\bt\s*\(\s*locale\s*,/.test(content)) {
          violations.push(file);
        }
      }
    }

    if (violations.length > 0) {
      throw new Error(
        `\n🚨 يُوجد ${violations.length} ملف ما زال يستخدم النمط القديم t(locale, 'ar', 'en'):\n${violations.map((f) => `  ${f}`).join('\n')}\n`,
      );
    }

    expect(violations).toHaveLength(0);
  });
});
