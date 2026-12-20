import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { and, asc, count, desc, eq, ilike, or, sql } from '@dukkan/db';
import PDFDocument from 'pdfkit';
import {
  customers,
  orderEvents,
  orderItems,
  orders,
  payments,
  products,
  shipments,
  storeSettings,
  stores,
} from '@dukkan/db';
import { canTransition, nextStatuses, parsePage, pageMeta, type OrderStatus } from '@dukkan/config';
import { DB, type DbHandle } from '../../../core/db.module';
import { CacheService } from '../../../core/cache.service';
import { AuditService } from '../../../core/audit.service';
import { QueueService } from '../../../core/queue.service';
import { money, storeBaseUrl } from '../../../common/utils';

const STATUS_LABEL: Record<string, string> = {
  pending: 'Pending',
  paid: 'Paid',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
};

@Injectable()
export class OrdersService {
  constructor(
    @Inject(DB) private readonly handle: DbHandle,
    private readonly cache: CacheService,
    private readonly queue: QueueService,
    private readonly audit: AuditService,
    private readonly config: ConfigService,
  ) {}

  private get db() {
    return this.handle.db;
  }

  async list(storeId: string, query: { page?: string; limit?: string; status?: string; q?: string }) {
    const params = parsePage(query.page, query.limit, 100);
    const conditions = [eq(orders.storeId, storeId)];
    if (query.status && STATUS_LABEL[query.status]) {
      conditions.push(eq(orders.status, query.status as OrderStatus));
    }
    if (query.q?.trim()) {
      const term = `%${query.q.trim()}%`;
      const numeric = parseInt(query.q.trim(), 10);
      const parts = [ilike(orders.email, term), ilike(orders.shippingName, term)];
      if (Number.isFinite(numeric)) parts.push(sql`${orders.number} = ${numeric}`);
      conditions.push(or(...parts)!);
    }
    const where = and(...conditions);
    const [rows, totalRow] = await Promise.all([
      this.db
        .select({
          id: orders.id,
          number: orders.number,
          trackingCode: orders.trackingCode,
          email: orders.email,
          phone: orders.phone,
          shippingName: orders.shippingName,
          status: orders.status,
          paymentMethod: orders.paymentMethod,
          paymentStatus: orders.paymentStatus,
          total: orders.total,
          currency: orders.currency,
          createdAt: orders.createdAt,
          itemCount: sql<number>`(select coalesce(sum(oi.qty),0) from order_items oi where oi.order_id = ${orders.id})`,
        })
        .from(orders)
        .where(where)
        .orderBy(desc(orders.createdAt))
        .limit(params.limit)
        .offset(params.offset),
      this.db.select({ value: count() }).from(orders).where(where),
    ]);
    return { items: rows, meta: pageMeta(Number(totalRow[0]?.value ?? 0), params) };
  }

  async detail(storeId: string, id: string) {
    const [order] = await this.db
      .select({ order: orders, customer: customers })
      .from(orders)
      .leftJoin(customers, eq(customers.id, orders.customerId))
      .where(and(eq(orders.id, id), eq(orders.storeId, storeId)))
      .limit(1);
    if (!order) throw new NotFoundException('ORDER_NOT_FOUND');
    const [store] = await this.db
      .select({ name: stores.name, slug: stores.slug, contactPhone: stores.contactPhone })
      .from(stores)
      .where(eq(stores.id, storeId))
      .limit(1);
    const [settings] = await this.db
      .select({ whatsappTemplates: storeSettings.whatsappTemplates })
      .from(storeSettings)
      .where(eq(storeSettings.storeId, storeId))
      .limit(1);
    const [itemRows, events, pays, ships] = await Promise.all([
      this.db
        .select({ item: orderItems, productSlug: products.slug })
        .from(orderItems)
        .leftJoin(products, eq(products.id, orderItems.productId))
        .where(eq(orderItems.orderId, id)),
      this.db.select().from(orderEvents).where(eq(orderEvents.orderId, id)).orderBy(asc(orderEvents.createdAt)),
      this.db.select().from(payments).where(eq(payments.orderId, id)).orderBy(desc(payments.createdAt)),
      this.db.select().from(shipments).where(eq(shipments.orderId, id)).orderBy(desc(shipments.createdAt)),
    ]);
    const items = itemRows.map((row) => ({ ...row.item, productSlug: row.productSlug }));
    return {
      order: order.order,
      store: store ?? { name: '', slug: '', contactPhone: null, currency: '' },
      whatsappTemplates: settings?.whatsappTemplates ?? {},
      customer: order.customer
        ? { id: order.customer.id, email: order.customer.email, name: order.customer.name, phone: order.customer.phone }
        : null,
      items,
      events,
      payments: pays,
      shipments: ships,
      nextStatuses: nextStatuses(order.order.status),
    };
  }

  async updateStatus(storeId: string, actorEmail: string, id: string, to: OrderStatus) {
    const { order } = await this.detail(storeId, id);
    if (!canTransition(order.status, to)) {
      throw new BadRequestException(`INVALID_TRANSITION:${order.status}->${to}`);
    }
    const [store] = await this.db.select().from(stores).where(eq(stores.id, storeId)).limit(1);

    await this.db.transaction(async (tx) => {
      const patch: Record<string, unknown> = { status: to, updatedAt: new Date() };
      if (to === 'paid') patch.paymentStatus = 'paid';
      if (to === 'delivered' && order.paymentMethod === 'cod') patch.paymentStatus = 'paid';
      if (to === 'refunded') patch.paymentStatus = 'refunded';
      await tx.update(orders).set(patch).where(eq(orders.id, id));
      await tx.insert(orderEvents).values({ orderId: id, type: to, message: `status:${to}`, actor: 'merchant' });

      if (to === 'paid') {
        const [existing] = await tx
          .select()
          .from(payments)
          .where(and(eq(payments.orderId, id), eq(payments.provider, 'cod')))
          .limit(1);
        if (existing) {
          await tx.update(payments).set({ status: 'captured' }).where(eq(payments.id, existing.id));
        } else {
          await tx.insert(payments).values({
            orderId: id,
            provider: order.paymentMethod === 'card' ? 'mock_card' : 'cod',
            status: 'captured',
            amount: order.total,
            reference: 'MANUAL-PAID',
          });
        }
      }

      if (to === 'cancelled' || to === 'refunded') {
        const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, id));
        for (const item of items) {
          if (!item.productId) continue;
          await tx
            .update(products)
            .set({ stock: sql`${products.stock} + ${item.qty}` })
            .where(eq(products.id, item.productId));
        }
      }
    });

    await this.cache.invalidate(storeId);
    void this.audit.log({
      storeId,
      actorEmail,
      action: 'order.status_changed',
      entity: 'order',
      entityId: id,
      meta: { from: order.status, to },
    });

    if (to === 'paid' && store) {
      void this.queue.enqueueWebhook({
        storeId,
        event: 'order.paid',
        data: { orderId: id, number: order.number, total: order.total, currency: order.currency },
      });
    }

    if (store) {
      const items = await this.db.select().from(orderItems).where(eq(orderItems.orderId, id));
      void this.queue.enqueueOrderEmail({
        type: 'order-status',
        to: order.email,
        statusLabel: STATUS_LABEL[to] ?? to,
        payload: {
          storeName: store.name,
          storeSlug: store.slug,
          currency: order.currency,
          orderNumber: order.number,
          customerName: order.shippingName,
          email: order.email,
          subtotal: order.subtotal,
          discount: order.discount,
          shippingFee: order.shippingFee,
          total: order.total,
          status: to,
          items: items.map((i) => ({ nameAr: i.nameAr, nameEn: i.nameEn, qty: i.qty, total: i.total })),
          webUrl: `${storeBaseUrl(
            this.config.get('WEB_URL') ?? 'http://localhost:3000',
            store.slug,
            'ar',
            this.config.get('ENABLE_SUBDOMAINS') === 'true',
          )}/account/orders`,
        },
      });
    }

    return this.detail(storeId, id);
  }

  async addShipment(storeId: string, actorEmail: string, id: string, input: { carrier: string; trackingNumber?: string }) {
    const { order } = await this.detail(storeId, id);
    const [shipment] = await this.db
      .insert(shipments)
      .values({ orderId: id, carrier: input.carrier, trackingNumber: input.trackingNumber ?? '', status: 'shipped' })
      .returning();
    if (order.status === 'processing' || order.status === 'paid') {
      if (canTransition(order.status, 'shipped')) {
        await this.updateStatus(storeId, actorEmail, id, 'shipped');
      }
    }
    void this.audit.log({ storeId, actorEmail, action: 'order.shipment_added', entity: 'order', entityId: id });
    return { shipment };
  }

  async invoiceBuffer(storeId: string, id: string): Promise<Buffer> {
    const { order, items } = await this.detail(storeId, id);
    const [store] = await this.db.select().from(stores).where(eq(stores.id, storeId)).limit(1);
    return new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.font('Helvetica-Bold').fontSize(20).text('INVOICE', { align: 'right' });
      doc.font('Helvetica').fontSize(10).fillColor('#666').text(`Dukkan · ${store?.name ?? ''}`, { align: 'right' });
      doc.moveDown(1.5);
      doc.fillColor('#000').fontSize(11);
      doc.text(`Invoice #: ${order.number}`);
      doc.text(`Date: ${new Date(order.createdAt).toISOString().slice(0, 10)}`);
      doc.text(`Status: ${order.status.toUpperCase()}`);
      doc.moveDown();
      doc.font('Helvetica-Bold').text('Bill to');
      doc.font('Helvetica');
      doc.text(order.shippingName);
      doc.text(order.email);
      doc.text(`${order.address.city} — ${order.address.street}`);
      doc.moveDown();
      doc.font('Helvetica-Bold').text('Items');
      doc.moveDown(0.5);

      const tableTop = doc.y;
      const colX = [50, 290, 360, 420, 500];
      doc.fontSize(10).font('Helvetica-Bold');
      doc.text('Item', colX[0]!, tableTop);
      doc.text('Qty', colX[1]!, tableTop);
      doc.text('Unit', colX[2]!, tableTop);
      doc.text('Total', colX[4]!, tableTop, { width: 60, align: 'right' });
      doc
        .moveTo(50, tableTop + 14)
        .lineTo(545, tableTop + 14)
        .strokeColor('#ddd')
        .stroke();
      doc.font('Helvetica');

      let y = tableTop + 22;
      for (const item of items) {
        doc.text(item.nameEn.slice(0, 48), colX[0]!, y, { width: 230 });
        doc.text(String(item.qty), colX[1]!, y);
        doc.text(money(Number(item.unitPrice)), colX[2]!, y);
        doc.text(money(Number(item.total)), colX[4]!, y, { width: 60, align: 'right' });
        y += 20;
        if (y > 720) {
          doc.addPage();
          y = 60;
        }
      }

      y += 8;
      doc.moveTo(300, y).lineTo(545, y).strokeColor('#ddd').stroke();
      y += 10;
      const line = (label: string, value: string, bold = false) => {
        doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').text(label, 350, y, { width: 90, align: 'right' });
        doc.text(`${value} ${order.currency}`, 445, y, { width: 100, align: 'right' });
        y += 16;
      };
      line('Subtotal', money(Number(order.subtotal)));
      line('Discount', `-${money(Number(order.discount))}`);
      line('Shipping', money(Number(order.shippingFee)));
      line('Total', money(Number(order.total)), true);

      doc.end();
    });
  }
}
