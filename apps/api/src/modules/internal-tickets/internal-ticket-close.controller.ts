import { Body, Controller, Param, Post, Req, UseGuards } from '@nestjs/common';
import { SessionAuthGuard, type AuthenticatedRequest } from '../../core/auth.guard.js';
import { CsrfGuard } from '../../core/csrf.guard.js';
import { InternalTicketsService } from './internal-tickets.service.js';

// Close a ticket that ended without success, with an admin-managed close reason.
// Role and department come from the server session only.
@Controller('internal-tickets')
@UseGuards(SessionAuthGuard)
export class InternalTicketCloseController {
  constructor(private readonly service: InternalTicketsService) {}

  @Post(':id/close')
  @UseGuards(CsrfGuard)
  async close(@Param('id') id: string, @Req() req: AuthenticatedRequest, @Body() dto: { closeReasonId?: string; closeDetails?: string }) {
    return this.service.closeWithoutCompletion(id, req.principal, dto ?? {});
  }
}
