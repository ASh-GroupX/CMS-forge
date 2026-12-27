import { Module } from '@nestjs/common';
import { InternalTicketsController } from './internal-tickets.controller.js';
import { InternalTicketNotesController } from './internal-ticket-notes.controller.js';
import { InternalTicketFieldsController } from './internal-ticket-fields.controller.js';
import { InternalTicketCloseController } from './internal-ticket-close.controller.js';
import { InternalTicketRemindersController } from './internal-ticket-reminders.controller.js';
import { InternalTicketsRepository } from './internal-tickets.repository.js';
import { InternalTicketsService } from './internal-tickets.service.js';
import { PrismaService } from '../../core/http-kernel.js';
import { AuthModule } from '../auth/auth.module.js';
import { AttachmentsModule } from '../attachments/attachments.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { CommunicationGroupsModule } from '../communication-groups/communication-groups.module.js';
import { AuditService } from '../../core/audit.service.js';
import { CsrfGuard } from '../../core/csrf.guard.js';
import { AuthService } from '../auth/auth.service.js';
import { SESSION_AUTH_SERVICE, SessionAuthGuard } from '../../core/auth.guard.js';

@Module({
  imports: [AuthModule, AttachmentsModule, NotificationsModule, CommunicationGroupsModule],
  controllers: [InternalTicketsController, InternalTicketNotesController, InternalTicketFieldsController, InternalTicketCloseController, InternalTicketRemindersController],
  providers: [
    InternalTicketsRepository, 
    InternalTicketsService, 
    PrismaService,
    AuditService,
    CsrfGuard,
    {
      provide: SESSION_AUTH_SERVICE,
      inject: [AuthService],
      useFactory: (authService: AuthService) => authService,
    },
    SessionAuthGuard,
  ],
  exports: [InternalTicketsService],
})
export class InternalTicketsModule {}
