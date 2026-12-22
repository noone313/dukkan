import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { type Transporter } from 'nodemailer';
import { formatMoney } from '@dukkan/config';
import { emailLog } from '@dukkan/db';
import { DB, type DbHandle } from './db.module';

interface OrderEmailItem {
  nameAr: string;
  nameEn: string;
  qty: number;
  total: string;
}

interface OrderEmailData {
  storeName: string;
  storeSlug: string;
  currency: string;
  orderNumber: number;
  customerName: string;
  email: string;
  subtotal: string;
  discount: string;
  shippingFee: string;
  total: string;
  status: string;
  items: OrderEmailItem[];
  webUrl: string;
}

const ROW = 'style="padding:10px 12px;border-bottom:1px solid #eee;text-align:start"';

/** FIX(A11): escape merchant/customer text before inserting it into email HTML. */
export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function layout(title: string, body: string): string {
  return `<!doctype html>
<html dir="rtl" lang="ar"><body style="margin:0;background:#f6f6f4;font-family:Tahoma,Arial,sans-serif;color:#222">
<div style="max-width:560px;margin:24px auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e5e5">
  <div style="background:#0f766e;color:#fff;padding:18px 24px;font-size:18px;font-weight:bold">${title}</div>
  <div style="padding:24px;line-height:1.8;font-size:14px">${body}</div>
  <div style="padding:16px 24px;background:#fafafa;font-size:11px;color:#888;text-align:center">Dukkan — sent by your store platform</div>
</div></body></html>`;
}

@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);
  private transporter: Transporter | null = null;
  private from: string;

  constructor(
    config: ConfigService,
    @Inject(DB) private readonly handle: DbHandle,
  ) {
    this.from = config.get<string>('MAIL_FROM') ?? 'Dukkan <no-reply@dukkan.local>';
    const host = config.get<string>('SMTP_HOST') ?? '';
    if (host) {
      this.transporter = nodemailer.createTransport({
        host,
        port: Number(config.get<string>('SMTP_PORT') ?? 587),
        secure: Number(config.get<string>('SMTP_PORT') ?? 587) === 465,
        auth: config.get<string>('SMTP_USER')
          ? { user: config.get<string>('SMTP_USER')!, pass: config.get<string>('SMTP_PASS') ?? '' }
          : undefined,
      });
    } else {
      this.logger.log('SMTP not configured — emails are logged to console and the email_log table');
    }
  }

  private async record(to: string, subject: string, html: string, status: string, error?: string) {
    try {
      await this.handle.db.insert(emailLog).values({ to, subject, html, status, error: error ?? null });
    } catch {
      /* email logging must never break the caller */
    }
  }

  async send(to: string, subject: string, html: string): Promise<void> {
    if (!this.transporter) {
      this.logger.log(`[email] to=${to} subject="${subject}"`);
      await this.record(to, subject, html, 'logged');
      return;
    }
    try {
      await this.transporter.sendMail({ from: this.from, to, subject, html });
      await this.record(to, subject, html, 'sent');
    } catch (err) {
      const message = (err as Error).message;
      await this.record(to, subject, html, 'failed', message);
      throw err;
    }
  }

  async sendOrderConfirmation(data: OrderEmailData): Promise<void> {
    const itemsRows = data.items
      .map(
        (i) =>
          `<tr><td ${ROW}>${escapeHtml(i.nameAr)} — ${escapeHtml(i.nameEn)}</td><td ${ROW}>×${escapeHtml(i.qty)}</td><td ${ROW}>${formatMoney(i.total, data.currency, 'ar')}</td></tr>`,
      )
      .join('');
    const safeName = escapeHtml(data.customerName);
    const safeStore = escapeHtml(data.storeName);
    const body = `
      <p>مرحبًا ${safeName}،</p>
      <p>استلمنا طلبك <strong>#${data.orderNumber}</strong> في متجر <strong>${safeStore}</strong>. سنبدأ تجهيزه قريبًا.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:13px">
        <thead><tr><th ${ROW}>المنتج</th><th ${ROW}>الكمية</th><th ${ROW}>الإجمالي</th></tr></thead>
        <tbody>${itemsRows}</tbody>
      </table>
      <table style="width:100%;font-size:13px">
        <tr><td>المجموع</td><td style="text-align:end">${formatMoney(data.subtotal, data.currency, 'ar')}</td></tr>
        <tr><td>الخصم</td><td style="text-align:end">-${formatMoney(data.discount, data.currency, 'ar')}</td></tr>
        <tr><td>الشحن</td><td style="text-align:end">${formatMoney(data.shippingFee, data.currency, 'ar')}</td></tr>
        <tr><td><strong>الإجمالي</strong></td><td style="text-align:end"><strong>${formatMoney(data.total, data.currency, 'ar')}</strong></td></tr>
      </table>
      <p>الحالة الحالية: <strong>${escapeHtml(data.status)}</strong></p>
      <p style="color:#666;font-size:12px">Thank you for your order at ${safeStore}. Order #${data.orderNumber} — total ${formatMoney(data.total, data.currency, 'en')}.</p>`;
    await this.send(data.email, `تأكيد الطلب #${data.orderNumber} — ${data.storeName}`, layout(`تم استلام طلبك / Order confirmed`, body));
  }

  async sendStatusUpdate(data: OrderEmailData, statusLabel: string): Promise<void> {
    const body = `
      <p>مرحبًا ${escapeHtml(data.customerName)}،</p>
      <p>تحدّثت حالة طلبك <strong>#${data.orderNumber}</strong> في <strong>${escapeHtml(data.storeName)}</strong> إلى:</p>
      <p style="font-size:18px"><strong>${escapeHtml(statusLabel)}</strong></p>
      <p><a href="${escapeHtml(data.webUrl)}" style="color:#0f766e">زيارة المتجر</a></p>`;
    await this.send(data.email, `تحديث طلبك #${data.orderNumber} — ${data.storeName}`, layout('تحديث حالة الطلب', body));
  }

  async sendPasswordReset(to: string, resetUrl: string): Promise<void> {
    const body = `
      <p>طلبت إعادة تعيين كلمة المرور لحسابك في Dukkan.</p>
      <p><a href="${resetUrl}" style="display:inline-block;background:#0f766e;color:#fff;padding:10px 20px;border-radius:8px;text-decoration:none">إعادة تعيين كلمة المرور</a></p>
      <p style="color:#666;font-size:12px">إن لم تطلب ذلك، تجاهل هذه الرسالة. الرابط صالح لساعة واحدة.</p>`;
    await this.send(to, 'إعادة تعيين كلمة المرور — Dukkan', layout('استعادة كلمة المرور', body));
  }
}
