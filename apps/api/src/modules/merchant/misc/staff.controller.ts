import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { hash } from '@node-rs/argon2';
import { and, count, eq } from 'drizzle-orm';
import { z } from 'zod';
import { storeMembers, stores, users } from '@dukkan/db';
import { PLANS } from '@dukkan/config';
import { DB, type DbHandle } from '../../../core/db.module';
import { AuditService } from '../../../core/audit.service';
import { JwtAuthGuard, StoreAccessGuard } from '../../../common/guards';
import type { ApiRequest } from '../../../common/types';
import { ZodPipe } from '../../../common/zod.pipe';
import { isOwner, newToken } from '../../../common/utils';

const inviteSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(100).optional(),
  role: z.enum(['merchant_owner', 'merchant_staff']).default('merchant_staff'),
});
const roleSchema = z.object({ role: z.enum(['merchant_owner', 'merchant_staff']) });

@ApiTags('merchant-staff')
@UseGuards(JwtAuthGuard, StoreAccessGuard)
@Controller('merchant/staff')
export class StaffController {
  constructor(
    @Inject(DB) private readonly handle: DbHandle,
    private readonly audit: AuditService,
  ) {}

  @Get()
  async list(@Req() req: ApiRequest) {
    const items = await this.handle.db
      .select({
        id: storeMembers.id,
        userId: users.id,
        email: users.email,
        name: users.name,
        role: storeMembers.role,
        createdAt: storeMembers.createdAt,
      })
      .from(storeMembers)
      .innerJoin(users, eq(users.id, storeMembers.userId))
      .where(eq(storeMembers.storeId, req.storeId!));
    return { items };
  }

  @Post()
  async invite(@Req() req: ApiRequest, @Body(new ZodPipe(inviteSchema)) body: z.infer<typeof inviteSchema>) {
    if (!isOwner(req.memberRole)) throw new ForbiddenException('OWNER_ONLY');
    const [store] = await this.handle.db.select().from(stores).where(eq(stores.id, req.storeId!)).limit(1);
    if (!store) throw new BadRequestException('STORE_NOT_FOUND');
    const plan = PLANS[store.plan];
    if (plan.maxStaff !== null) {
      const [memberCount] = await this.handle.db
        .select({ value: count() })
        .from(storeMembers)
        .where(eq(storeMembers.storeId, req.storeId!));
      if (Number(memberCount?.value ?? 0) >= plan.maxStaff) throw new ForbiddenException('PLAN_LIMIT_STAFF');
    }

    const email = body.email.toLowerCase().trim();
    let password: string | null = null;
    let [user] = await this.handle.db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user) {
      password = body.password ?? `Dk-${newToken(6)}`;
      const passwordHash = await hash(password);
      [user] = await this.handle.db
        .insert(users)
        .values({ email, name: body.name.trim(), passwordHash })
        .returning();
    }
    const [existingMember] = await this.handle.db
      .select()
      .from(storeMembers)
      .where(and(eq(storeMembers.storeId, req.storeId!), eq(storeMembers.userId, user!.id)))
      .limit(1);
    if (existingMember) throw new BadRequestException('ALREADY_MEMBER');

    const [member] = await this.handle.db
      .insert(storeMembers)
      .values({ storeId: req.storeId!, userId: user!.id, role: body.role })
      .returning();
    void this.audit.log({
      storeId: req.storeId!,
      actorEmail: req.user!.email,
      action: 'staff.added',
      entity: 'user',
      entityId: user!.id,
      meta: { role: body.role },
    });
    return {
      member: { id: member!.id, userId: user!.id, email: user!.email, name: user!.name, role: member!.role },
      generatedPassword: password && !body.password ? password : undefined,
    };
  }

  @Patch(':id')
  async updateRole(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Body(new ZodPipe(roleSchema)) body: z.infer<typeof roleSchema>,
  ) {
    if (!isOwner(req.memberRole)) throw new ForbiddenException('OWNER_ONLY');
    const [row] = await this.handle.db
      .update(storeMembers)
      .set({ role: body.role })
      .where(and(eq(storeMembers.id, id), eq(storeMembers.storeId, req.storeId!)))
      .returning();
    if (!row) throw new BadRequestException('MEMBER_NOT_FOUND');
    void this.audit.log({ storeId: req.storeId!, actorEmail: req.user!.email, action: 'staff.role_changed', entity: 'user', entityId: row.userId, meta: { role: body.role } });
    return { member: row };
  }

  @Delete(':id')
  async remove(@Req() req: ApiRequest, @Param('id') id: string) {
    if (!isOwner(req.memberRole)) throw new ForbiddenException('OWNER_ONLY');
    const [member] = await this.handle.db
      .select()
      .from(storeMembers)
      .where(and(eq(storeMembers.id, id), eq(storeMembers.storeId, req.storeId!)))
      .limit(1);
    if (!member) throw new BadRequestException('MEMBER_NOT_FOUND');
    if (member.role === 'merchant_owner') throw new BadRequestException('CANNOT_REMOVE_OWNER');
    await this.handle.db.delete(storeMembers).where(eq(storeMembers.id, id));
    void this.audit.log({ storeId: req.storeId!, actorEmail: req.user!.email, action: 'staff.removed', entity: 'user', entityId: member.userId });
    return { ok: true };
  }
}
