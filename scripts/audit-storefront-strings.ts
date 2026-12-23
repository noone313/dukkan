import { readFileSync } from 'node:fs';
import { glob } from 'glob';

/**
 * Script: scripts/audit-storefront-strings.ts
 *
 *akes ملفات الثيمات ومكونات المتجر ويكشف النصوص الصلبة (hardcoded strings)
 * العربية أو الإنجليزية داخل JSX أو props أو aria-label/placeholder/alt
 * خارج نظام المفاتيح (t() أو كتالوج النصوص).
 *
 * الاستخدام:
 *   npx tsx scripts/audit-storefront-strings.ts
 */

const ARABIC_RE = /[\u0600-\u06FF]/;

// أنماط تُستثنى تماماً (ليست نصوص واجهة)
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
];

const EXCLUDE_SUFFIXES = [
  'px', 'rem', 'em', '%', 'ms', 's', 'vw', 'vh',
];

function isExcluded(str: string): boolean {
  if (EXCLUDE_EXACT.has(str)) return true;
  for (const prefix of EXCLUDE_PREFIXES) {
    if (str.startsWith(prefix)) return true;
  }
  for (const suffix of EXCLUDE_SUFFIXES) {
    if (str.endsWith(suffix) && str.length > 1 && !isNaN(Number(str.slice(0, -suffix.length)))) return true;
  }
  // أرقام فقط
  if (/^\d+(\.\d+)?$/.test(str)) return true;
  // علامة واحدة أو رمز
  if (/^[^\w\s]{1,3}$/.test(str)) return true;
  // سلسلة div/span/section وغيرها من HTML tags بأقواس
  if (/^(div|span|section|article|header|footer|nav|main|ul|ol|li|a|p|h[1-6]|button|input|form|label|dl|dt|dd)$/i.test(str)) return true;
  return false;
}

function looksLikeUIText(str: string): boolean {
  const trimmed = str.trim();
  if (trimmed.length < 2) return false;
  if (isExcluded(trimmed)) return false;
  // نص عربي
  if (ARABIC_RE.test(trimmed)) return true;
  // سلسلة إنجليزية تحتوي على مسافات أو علامات ترقيم (نص واجهة محتمل)
  if (/^[A-Za-z][A-Za-z\s\-'.,!?/:]{2,}$/.test(trimmed)) return true;
  return false;
}

// استخراج السلاسل النصية من سطر كود (بين علامتي اقتباس)
// يُعالج الهروب (\')
function extractStringLiterals(line: string): { value: string; quote: string; start: number }[] {
  const results: { value: string; quote: string; start: number }[] = [];
  // مطابقة السلاسل بين علامتي اقتباس أحادية أو مزدوجة (وليس backtick للتemplating)
  const re = /(['"])((?:\\.|(?!\1).)*?)\1/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(line)) !== null) {
    results.push({ value: match[2], quote: match[1], start: match.index });
  }
  return results;
}

interface Finding {
  file: string;
  line: number;
  column: number;
  value: string;
  quote: string;
  context: string;
  type: 'jsx-text' | 'attribute' | 'ternary' | 'other';
}

async function main() {
  const patterns = [
    'packages/ui/src/themes/**/*.{tsx,ts}',
    'apps/web/src/components/store/**/*.{tsx,ts}',
  ];

  const files: string[] = [];
  for (const pattern of patterns) {
    const matched = await glob(pattern, { absolute: true });
    files.push(...matched);
  }

  const uniqueFiles = [...new Set(files)].sort();
  const findings: Finding[] = [];
  const scannedFiles: string[] = [];

  for (const file of uniqueFiles) {
    let content: string;
    try {
      content = readFileSync(file, 'utf-8');
    } catch {
      continue;
    }
    scannedFiles.push(file);

    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // تخطي الأسطر التي تحتوي على استدعاء t() أو createTranslator أو useI18n
      if (/\bt\s*\(/.test(line) || /createTranslator|useI18n/.test(line)) continue;

      // تخطي أسطر الاستيراد (import)
      if (/^\s*import\s/.test(line)) continue;

      // تخطي أسطر التصدير (export) وحدها
      if (/^\s*export\s/.test(line) && !/(=|\(|const|function)/.test(line)) continue;

      const literals = extractStringLiterals(line);
      for (const lit of literals) {
        if (isExcluded(lit.value)) continue;
        if (!looksLikeUIText(lit.value)) continue;

        // تحديد نوع الإfindings
        let type: Finding['type'] = 'other';
        const before = line.slice(0, lit.start).trimEnd();
        const after = line.slice(lit.start + lit.quote.length + lit.value.length + lit.quote.length).trimStart();

        // نص داخل JSX (بين علامات الفتح والإغلاق)
        if (before.endsWith('>') || before.endsWith('}')) {
          type = 'jsx-text';
        }
        // سمة aria-label/placeholder/alt/title/label
        else if (/(aria-label|placeholder|alt|title|label)\s*=\s*['"]$/.test(before) || after.startsWith('}')) {
          type = 'attribute';
        }
        // جزء من ثلاثية مشروطة
        else if (line.includes('?') && line.includes(':')) {
          type = 'ternary';
        }

        findings.push({
          file,
          line: i + 1,
          column: lit.start + 1,
          value: lit.value,
          quote: lit.quote,
          context: line.trim().slice(0, 140),
          type,
        });
      }
    }
  }

  // إزالة المكررات
  const seen = new Set<string>();
  const uniqueFindings = findings.filter((f) => {
    const id = `${f.file}:${f.line}:${f.value}`;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });

  console.log(`\n🔍 تم مسح ${scannedFiles.length} ملف`);
  console.log(`📌 وُجدت ${uniqueFindings.length} نص صلب محتمل\n`);

  if (uniqueFindings.length === 0) {
    console.log('✅ لا توجد نصوص صلبة في مكونات المتجر والثيمات.');
    process.exit(0);
  }

  // تجميع حسب الملف
  const byFile = new Map<string, Finding[]>();
  for (const f of uniqueFindings) {
    const arr = byFile.get(f.file) ?? [];
    arr.push(f);
    byFile.set(f.file, arr);
  }

  let total = 0;
  for (const [file, fileFindings] of byFile) {
    console.log(`\n📄 ${file}`);
    for (const f of fileFindings) {
      total++;
      console.log(`   سطر ${f.line}:${f.column} [${f.type}] — ${f.quote}${f.value}${f.quote}`);
      console.log(`      └─ ${f.context}`);
    }
  }

  console.log(`\n═════════════════════════════════════════════════════════════════════════════\n`);
  console.log(`إجمالي النتائج: ${uniqueFindings.length} نص صلب`);
  console.log(`ℹ️  نصوص خاصة بثيم واحد يجب أن تأخذ مفتاحاً بنطاق الثيم (theme.*.*)`);
  console.log(`ℹ️  النصوص المشتركة يجب أن تأخذ مفتاحاً بنطاق عام (storefront.*.*)`);
  console.log(`\n🚨 فشل التدقيق: توجد نصوص صلبة تحتاج تحويلاً إلى مفاتيح كتالوج.`);
  process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
