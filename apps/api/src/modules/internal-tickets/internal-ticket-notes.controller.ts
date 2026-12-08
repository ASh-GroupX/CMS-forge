import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { SessionAuthGuard, type AuthenticatedRequest } from '../../core/auth.guard.js';
import { CsrfGuard } from '../../core/csrf.guard.js';
import { AddNoteDto } from './dto/update-internal-ticket.dto.js';
import { InternalTicketsService } from './internal-tickets.service.js';

@Controller('internal-tickets')
@UseGuards(SessionAuthGuard)
export class InternalTicketNotesController {
  constructor(private readonly service: InternalTicketsService) {}

  @Post(':id/notes')
  @UseGuards(CsrfGuard)
  async addNote(@Param('id') id: string, @Req() req: AuthenticatedRequest, @Body() dto: AddNoteDto) {
    return this.service.addNote(id, req.principal!.userId, dto, req.principal);
  }

  @Get(':id/mention-targets')
  async mentionTargets(@Param('id') id: string, @Query('q') query: string | undefined, @Req() req: AuthenticatedRequest) {
    return this.service.mentionTargets(id, req.principal, query ?? '');
  }
}
