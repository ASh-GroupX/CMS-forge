import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { SessionAuthGuard, type AuthenticatedRequest } from '../../core/auth.guard.js';
import { CsrfGuard } from '../../core/csrf.guard.js';
import { InternalTicketsRepository } from './internal-tickets.repository.js';
import {
  cancelTicketReminder,
  completeTicketReminder,
  createTicketReminder,
  listMyTicketReminders,
  type ReminderInput,
} from './internal-ticket-reminders.js';

// Personal reminders on internal tickets. The owner comes from the server session only.
@Controller('internal-tickets')
@UseGuards(SessionAuthGuard)
export class InternalTicketRemindersController {
  constructor(private readonly repository: InternalTicketsRepository) {}

  @Get('reminders/mine')
  async listMine(@Req() req: AuthenticatedRequest) {
    return this.repository.transaction((tx) => listMyTicketReminders(tx, req.principal!.userId));
  }

  @Post(':id/reminders')
  @UseGuards(CsrfGuard)
  async create(@Param('id') id: string, @Req() req: AuthenticatedRequest, @Body() dto: ReminderInput) {
    return this.repository.transaction((tx) => createTicketReminder(tx, req.principal!, id, dto ?? {}));
  }

  @Post('reminders/:reminderId/done')
  @UseGuards(CsrfGuard)
  async done(@Param('reminderId') reminderId: string, @Req() req: AuthenticatedRequest) {
    return this.repository.transaction((tx) => completeTicketReminder(tx, req.principal!.userId, reminderId));
  }

  @Post('reminders/:reminderId/cancel')
  @UseGuards(CsrfGuard)
  async cancel(@Param('reminderId') reminderId: string, @Req() req: AuthenticatedRequest) {
    return this.repository.transaction((tx) => cancelTicketReminder(tx, req.principal!.userId, reminderId));
  }
}
