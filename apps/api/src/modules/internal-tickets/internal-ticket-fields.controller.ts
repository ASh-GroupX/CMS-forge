import { Body, Controller, Param, Put, Req, UseGuards } from '@nestjs/common';
import { SessionAuthGuard, type AuthenticatedRequest } from '../../core/auth.guard.js';
import { CsrfGuard } from '../../core/csrf.guard.js';
import { InternalTicketsService } from './internal-tickets.service.js';

// Receiving-department managers complete or correct department fields (car, root cause, ...)
// after the ticket was created; role and department come from the server session only.
@Controller('internal-tickets')
@UseGuards(SessionAuthGuard)
export class InternalTicketFieldsController {
  constructor(private readonly service: InternalTicketsService) {}

  @Put(':id/custom-fields')
  @UseGuards(CsrfGuard)
  async updateFields(@Param('id') id: string, @Req() req: AuthenticatedRequest, @Body() dto: { values?: Record<string, unknown>; acknowledgedPhoneFields?: string[] }) {
    return this.service.updateTicketFields(id, dto?.values, req.principal, dto?.acknowledgedPhoneFields);
  }
}
