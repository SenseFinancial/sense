import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AppController } from './app.controller';
import { PlaidAuthenticationService } from './service/plaid/plaidAuthenticationService';
import { PlaidClientApiWrapperService } from './service/plaid/plaidClientApiWrapperService';
import { PlaidTransactionsService } from './service/plaid/plaidTransactionsService';
import { PlaidTransactionsCategoryService } from './service/plaid/plaidTransactionsCategoryService';
import { Database } from './database/database';
import { Logger } from './infrastructure/logger';
import { Configuration } from './infrastructure/configuration';
import { Authentication } from './infrastructure/authentication';
import { PoolFactory } from './database/poolFactory';
import { Encryption } from './infrastructure/encryption';
import { TransactionsService } from './service/transactionsService';
import { AnalysisService } from './service/analysisService';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
  ],
  controllers: [AppController],
  providers: [
    PlaidAuthenticationService,
    PlaidClientApiWrapperService,
    PlaidTransactionsService,
    PlaidTransactionsCategoryService,
    Database,
    Logger,
    Configuration,
    PoolFactory,
    Authentication,
    Encryption,
    TransactionsService,
    AnalysisService
  ],
})
export class AppModule { }
