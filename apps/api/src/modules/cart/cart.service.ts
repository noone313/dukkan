import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { and, eq, isNull } from 'drizzle-orm';
import { cartItems, carts, productVariants, products } from '@dukkan/db';
import { DB, type DbHandle } from '../../core/db.module';
import { StorefrontService } from '../storefront/storefront.service';
import { num } from '../../common/utils';

export interface CartView {
  items: {
    id: string;
    productId: string;
    variantId: string | null;
    slug: string;
    nameAr: string;
    nameEn: string;
    variantNameAr: string | null;
    variantNameEn: string | null;
    images: string[];
    unitPrice: number;
    qty: number;
    stock: number;
    lineTotal: number;
  }[];
  count: number;
  subtotal: number;
}

@Injectable()
export class CartService {
  constructor(
    @Inject(DB) private readonly handle: DbHandle,
    private readonly storefront: StorefrontService,
  ) {}

  private get db() {
    return this.handle.db;
  }

  async findCart(storeId: string, token: string | undefined) {
    if (!token) return null;
    const [cart] = await this.db
      .select()
      .from(carts)
      .where(and(eq(carts.token, token), eq(carts.storeId, storeId)))
      .limit(1);
    return cart ?? null;
  }

  async ensureCart(storeId: string, token: string | undefined) {
    const existing = await this.findCart(storeId, token);
    if (existing) return { cart: existing, token: token! };
    const newToken = randomUUID();
    const [cart] = await this.db.insert(carts).values({ storeId, token: newToken }).returning();
    return { cart: cart!, token: newToken };
  }

  async viewByToken(storeId: string, token: string | undefined): Promise<CartView> {
    const cart = await this.findCart(storeId, token);
    if (!cart) return { items: [], count: 0, subtotal: 0 };
    return this.view(cart.id);
  }

  async view(cartId: string): Promise<CartView> {
    const rows = await this.db
      .select({
        id: cartItems.id,
        productId: cartItems.productId,
        variantId: cartItems.variantId,
        qty: cartItems.qty,
        slug: products.slug,
        nameAr: products.nameAr,
        nameEn: products.nameEn,
        images: products.images,
        productPrice: products.price,
        salePrice: products.salePrice,
        productStock: products.stock,
        productStatus: products.status,
        variantNameAr: productVariants.nameAr,
        variantNameEn: productVariants.nameEn,
        variantPrice: productVariants.price,
        variantStock: productVariants.stock,
      })
      .from(cartItems)
      .innerJoin(products, eq(products.id, cartItems.productId))
      .leftJoin(productVariants, eq(productVariants.id, cartItems.variantId))
      .where(eq(cartItems.cartId, cartId))
      .orderBy(cartItems.createdAt);

    const items = rows.map((r) => {
      const unitPrice =
        r.variantPrice !== null && r.variantPrice !== undefined
          ? num(r.variantPrice)
          : r.salePrice !== null && num(r.salePrice) < num(r.productPrice)
            ? num(r.salePrice)
            : num(r.productPrice);
      const stock = r.variantId ? (r.variantStock ?? 0) : r.productStock;
      return {
        id: r.id,
        productId: r.productId,
        variantId: r.variantId,
        slug: r.slug,
        nameAr: r.nameAr,
        nameEn: r.nameEn,
        variantNameAr: r.variantNameAr,
        variantNameEn: r.variantNameEn,
        images: r.images,
        unitPrice,
        qty: r.qty,
        stock,
        lineTotal: Math.round(unitPrice * r.qty * 100) / 100,
      };
    });
    const subtotal = Math.round(items.reduce((s, i) => s + i.lineTotal, 0) * 100) / 100;
    return { items, count: items.reduce((s, i) => s + i.qty, 0), subtotal };
  }

  async addItem(slug: string, cartToken: string | undefined, input: { productId: string; variantId?: string | null; qty: number }) {
    const { store } = await this.storefront.requireStore(slug);
    const [product] = await this.db
      .select()
      .from(products)
      .where(and(eq(products.id, input.productId), eq(products.storeId, store.id), eq(products.status, 'active')))
      .limit(1);
    if (!product) throw new BadRequestException('PRODUCT_NOT_FOUND');

    let availableStock = product.stock;
    let variantId: string | null = null;
    if (input.variantId) {
      const [variant] = await this.db
        .select()
        .from(productVariants)
        .where(and(eq(productVariants.id, input.variantId), eq(productVariants.productId, product.id)))
        .limit(1);
      if (!variant) throw new BadRequestException('VARIANT_NOT_FOUND');
      variantId = variant.id;
      availableStock = variant.stock;
    }

    const { cart, token } = await this.ensureCart(store.id, cartToken);

    const existingWhere = and(
      eq(cartItems.cartId, cart.id),
      eq(cartItems.productId, product.id),
      variantId ? eq(cartItems.variantId, variantId) : isNull(cartItems.variantId),
    );
    const [existing] = await this.db.select().from(cartItems).where(existingWhere).limit(1);
    const nextQty = (existing?.qty ?? 0) + Math.max(1, input.qty);
    if (nextQty > availableStock) throw new BadRequestException('OUT_OF_STOCK');

    if (existing) {
      await this.db.update(cartItems).set({ qty: nextQty }).where(eq(cartItems.id, existing.id));
    } else {
      await this.db
        .insert(cartItems)
        .values({ cartId: cart.id, productId: product.id, variantId, qty: Math.max(1, input.qty) });
    }
    await this.db.update(carts).set({ updatedAt: new Date() }).where(eq(carts.id, cart.id));
    return { cartToken: token, cart: await this.view(cart.id) };
  }

  async updateItem(slug: string, cartToken: string | undefined, itemId: string, qty: number) {
    const { store } = await this.storefront.requireStore(slug);
    const cart = await this.findCart(store.id, cartToken);
    if (!cart) throw new BadRequestException('CART_NOT_FOUND');
    const [row] = await this.db
      .select({
        id: cartItems.id,
        productStock: products.stock,
        variantId: cartItems.variantId,
        variantStock: productVariants.stock,
      })
      .from(cartItems)
      .innerJoin(products, eq(products.id, cartItems.productId))
      .leftJoin(productVariants, eq(productVariants.id, cartItems.variantId))
      .where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id)))
      .limit(1);
    if (!row) throw new BadRequestException('ITEM_NOT_FOUND');
    const stock = row.variantId ? (row.variantStock ?? 0) : row.productStock;
    if (qty < 1) throw new BadRequestException('INVALID_QTY');
    if (qty > stock) throw new BadRequestException('OUT_OF_STOCK');
    await this.db.update(cartItems).set({ qty }).where(eq(cartItems.id, itemId));
    return this.view(cart.id);
  }

  async removeItem(slug: string, cartToken: string | undefined, itemId: string) {
    const { store } = await this.storefront.requireStore(slug);
    const cart = await this.findCart(store.id, cartToken);
    if (!cart) throw new BadRequestException('CART_NOT_FOUND');
    await this.db.delete(cartItems).where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id)));
    return this.view(cart.id);
  }

  async clear(slug: string, cartToken: string | undefined) {
    const { store } = await this.storefront.requireStore(slug);
    const cart = await this.findCart(store.id, cartToken);
    if (!cart) return { items: [], count: 0, subtotal: 0 };
    await this.db.delete(cartItems).where(eq(cartItems.cartId, cart.id));
    return this.view(cart.id);
  }
}
