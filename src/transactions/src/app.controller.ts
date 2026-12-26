import { Controller, Get, Query, Headers, UnauthorizedException, InternalServerErrorException, Post, Body } from '@nestjs/common';
import { PlaidTransactionsService } from './service/plaid/plaidTransactionsService';
import { Authentication } from './infrastructure/authentication';
import { JOSEError } from 'jose/errors';
import { PlaidError } from 'plaid';
import type { AddEntityDto } from './dto/AddEntityDto';
import { Logger } from './infrastructure/logger';
import type { AddTransactionsDto } from './dto/AddTransactionsDto';
import { TransactionsService } from './service/transactionsService';
import { AnalysisService } from './service/analysisService';
import type { TransactionInclusionDto, UpdateInclusionDto } from './dto/UpdateInclusionDto';

@Controller()
export class AppController {
  constructor(
    private readonly plaidTransactionsService: PlaidTransactionsService,
    private readonly transactionsService: TransactionsService,
    private readonly analysisService: AnalysisService,
    private readonly authentication: Authentication,
    private readonly logger: Logger) { }

  @Get('beginTransactionsSync')
  async beginTransactionsSync(@Headers('authorization') token: string, @Query('clientId') clientId: string) {
    return this.runWithErrorCatchAndAuthentication('beginTransactionsSync', `for clientId ${clientId}`, token, async () => {
      return await this.plaidTransactionsService.transactionsSync(clientId);
    });
  }

  @Get('getAccessTokenForClientId')
  async getAccessTokenForClientId(@Headers('authorization') token: string, @Query('clientId') clientId: string) {
    return this.runWithErrorCatchAndAuthentication('getAccessTokenForClientId', `for clientId ${clientId}`, token, async () => {
      return await this.plaidTransactionsService.getAccessTokenForClientId(clientId);
    });
  }

  @Post('addEntity')
  async addEntity(@Headers('authorization') token: string, @Body() addEntityDto: AddEntityDto) {
    return this.runWithErrorCatchAndAuthentication('addEntity', `for clientId ${addEntityDto.clientId}`, token, async () => {
      await this.transactionsService.addEntity(addEntityDto.clientId, addEntityDto.accessToken, addEntityDto.providerEntityId);
    });
  }

  @Get('getTransactions')
  async getTransactions(
    @Headers('authorization') token: string,
    @Query('clientId') clientId: string,
    @Query('sortKey') sortKey: string,
    @Query('sortDirection') sortDirection: string,
    @Query('pageSize') pageSize: number,
    @Query('currentPage') currentPage: number,
    @Query('filter') filterString: string
  ) {
    const filter = filterString ? JSON.parse(filterString) : {};
    return this.runWithErrorCatchAndAuthentication('getTransactions', `for clientId ${clientId}`, token, async () => {
      return await this.transactionsService.getTransactionsForClientId(clientId, sortKey, sortDirection, pageSize, currentPage, filter);
    });
  }

  @Post('addTransactions')
  async addTransactions(@Headers('authorization') token: string, @Body() addTransactionsDto: AddTransactionsDto) {
    return this.runWithErrorCatchAndAuthentication('addTransactions', `for clientId ${addTransactionsDto.clientId}`, token, async () => {
      await this.transactionsService.addTransactions(addTransactionsDto.clientId, addTransactionsDto.transactions);
    });
  }

  @Get('getCashFlow')
  async getCashFlow(@Headers('authorization') token: string, @Query('clientId') clientId: string) {
    return this.runWithErrorCatchAndAuthentication('getCashFlow', `for clientId ${clientId}`, token, async () => {
      return await this.analysisService.getCashFlow(clientId);
    });
  }

  @Get('projectCashFlow')
  async projectCashFlow(@Headers('authorization') token: string, @Query('clientId') clientId: string) {
    return this.runWithErrorCatchAndAuthentication('projectCashFlow', `for clientId ${clientId}`, token, async () => {
      return await this.analysisService.projectCashFlow(clientId);
    });
  }

  @Post('updateInclusion')
  async updateInclusion(@Headers('authorization') token: string, @Body() updateInclusionDto: UpdateInclusionDto) {
    return this.runWithErrorCatchAndAuthentication('updateInclusion', `for clientId ${updateInclusionDto.clientId} with count ${updateInclusionDto.transactionInclusion?.length}`, token, async () => {
      return await this.transactionsService.updateInclusion(updateInclusionDto.clientId, updateInclusionDto.transactionInclusion);
    });
  }

  private async runWithErrorCatchAndAuthentication(methodName: string, identifier: string, token: string, func: () => Promise<any>) {
    try {
      this.logger.info(`Starting method ${methodName} ${identifier}.`);
      await this.authentication.verifyJwt(token);

      return await func();
    } catch (error: any) {
      console.log(error);
      if (error instanceof JOSEError) {
        throw new UnauthorizedException('Authentication failed');
      }

      const plaidError = error.response?.data as PlaidError | undefined;
      if (plaidError) {
        throw new InternalServerErrorException({
          error: {
            message: plaidError.error_message,
            type: plaidError.error_type,
            code: plaidError.error_code,
            display_message: plaidError.display_message,
          },
        });
      }

      throw new InternalServerErrorException(`Failed to method ${methodName}.`);
    } finally {
      this.logger.info(`Ending method ${methodName} ${identifier}.`);
    }
  }
}
