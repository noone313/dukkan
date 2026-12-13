import { getMessages, type Locale } from '@dukkan/i18n';

export type Messages = Record<string, unknown>;

export function lookup(messages: Messages, key: string): string | undefined {
  let node: unknown = messages;
  for (const part of key.split('.')) {
    if (typeof node !== 'object' || node === null) return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === 'string' ? node : undefined;
}

export function interpolate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

export type Translator = (key: string, vars?: Record<string, string | number>) => string;

export function createTranslator(locale: Locale): Translator {
  const messages = getMessages(locale) as unknown as Messages;
  return (key, vars) => interpolate(lookup(messages, key) ?? key, vars);
}
