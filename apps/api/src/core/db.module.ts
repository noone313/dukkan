import { createDb, type Database } from '@dukkan/db';
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export const DB = Symbol('DB');

export interface DbHandle {
  db: Database;
  client: ReturnType<typeof createDb>['client'];
}

@Global()
@Module({
  providers: [
    {
      provide: DB,
      inject: [ConfigService],
      useFactory: (config: ConfigService): DbHandle => {
        const url = config.get<string>('DATABASE_URL');
        if (!url) throw new Error('DATABASE_URL is not configured');
        return createDb(url);
      },
    },
  ],
  exports: [DB],
})
export class DbModule {}
