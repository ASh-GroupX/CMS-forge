import { PortalIntakeModule } from '../portal-intake/portal-intake.module.js';
import { PortalIntakeService } from '../portal-intake/portal-intake.service.js';
import { CustomersModule } from '../customers/customers.module.js';
import { CustomersService } from '../customers/customers.service.js';
import { ComplaintIntakeController } from './complaint-intake.controller.js';
import { ComplaintIntakeService } from './complaint-intake.service.js';
import { ComplaintIntakeRepository } from './complaint-intake.repository.js';
import { Module, forwardRef } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuditService } from '../../core/audit.service.js';
import { DynamicPermissionGuard, PermissionGuard, RbacGuard, SESSION_AUTH_SERVICE, SessionAuthGuard } from '../../core/auth.guard.js';
import { CsrfGuard } from '../../core/csrf.guard.js';
import { SettingPermissionGuard } from '../../core/setting-permission.guard.js';
import { PrismaService } from '../../core/http-kernel.js';
import { AuthModule } from '../auth/auth.module.js';
import { AuthService } from '../auth/auth.service.js';
import { AssignmentsModule } from '../assignments/assignments.module.js';
import { AssignmentsService } from '../assignments/assignments.service.js';
import { CasesModule } from '../cases/cases.module.js';
import { CasesService } from '../cases/cases.service.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { SlaModule } from '../sla/sla.module.js';
import { SlaService } from '../sla/sla.service.js';
import { SurveysModule } from '../surveys/surveys.module.js';
import { SurveysService } from '../surveys/surveys.service.js';
import { TasksModule } from '../tasks/tasks.module.js';
import { TasksService } from '../tasks/tasks.service.js';
import { CommunicationGroupsModule } from '../communication-groups/communication-groups.module.js';
import { CommunicationGroupsService } from '../communication-groups/communication-groups.service.js';
import { ComplaintsController } from './complaints.controller.js';
import { ComplaintFormOptionsService } from './complaint-form-options.service.js';
import { ComplaintRelationsRepository } from './complaint-relations.repository.js';
import { ComplaintRelationsService } from './complaint-relations.service.js';
import { ComplaintsBoardRepository } from './complaints.board.repository.js';
import { ComplaintsBoardService } from './complaints.board.service.js';
import { ComplaintsRepository } from './complaints.repository.js';
import { ComplaintsService } from './complaints.service.js';

import { ComplaintTemplatesController } from './complaint-templates.controller.js';
import { ComplaintTemplatesService } from './complaint-templates.service.js';
import { ComplaintSettingsController } from './complaint-settings.controller.js';
import { ComplaintSettingsService } from './complaint-settings.service.js';

@Module({
  imports: [AuthModule, PortalIntakeModule, CustomersModule, AssignmentsModule, NotificationsModule, CasesModule, SlaModule, TasksModule, CommunicationGroupsModule, forwardRef(() => SurveysModule)],
  controllers: [ComplaintIntakeController, ComplaintsController, ComplaintTemplatesController, ComplaintSettingsController],
  providers: [
    { provide: ComplaintIntakeRepository, inject: [PrismaService], useFactory: (prisma: PrismaService) => new ComplaintIntakeRepository(prisma) },
    { provide: ComplaintIntakeService, inject: [ComplaintIntakeRepository, AuditService, AssignmentsService, CustomersService, ComplaintFormOptionsService, SlaService, PortalIntakeService], useFactory: (repo: ComplaintIntakeRepository, audit: AuditService, assignments: AssignmentsService,
        customers: CustomersService, catalog: ComplaintFormOptionsService, sla: SlaService, configuration: PortalIntakeService) => new ComplaintIntakeService(repo, audit, assignments, customers, catalog, sla, configuration) },
    PrismaService,
    {
      provide: AuditService,
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) => new AuditService(prisma),
    },
    {
      provide: ComplaintFormOptionsService,
      inject: [PrismaService, PortalIntakeService],
      useFactory: (prisma: PrismaService, configuration: PortalIntakeService) => new ComplaintFormOptionsService(prisma, configuration),
    },
    {
      provide: ComplaintsRepository,
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) => new ComplaintsRepository(prisma),
    },
    {
      provide: ComplaintRelationsRepository,
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) => new ComplaintRelationsRepository(prisma),
    },
    {
      provide: ComplaintRelationsService,
      inject: [ComplaintRelationsRepository, AuditService],
      useFactory: (repository: ComplaintRelationsRepository, audit: AuditService) => new ComplaintRelationsService(repository, audit),
    },
    {
      provide: ComplaintsService,
      inject: [ComplaintsRepository, AuditService, NotificationsService, CasesService, SlaService, SurveysService, TasksService, CommunicationGroupsService, AssignmentsService, PortalIntakeService],
      useFactory: (
        repository: ComplaintsRepository,
        audit: AuditService,
        notifications: NotificationsService,
        cases: CasesService,
        sla: SlaService,
        surveys: SurveysService,
        tasks: TasksService,
        groups: CommunicationGroupsService,
        assignments: AssignmentsService,
        configuration: PortalIntakeService,
      ) => new ComplaintsService(repository, audit, notifications, cases, sla, surveys, tasks, groups, assignments, configuration),
    },
    {
      provide: ComplaintTemplatesService,
      inject: [ComplaintsRepository, AuditService],
      useFactory: (repository: ComplaintsRepository, audit: AuditService) => new ComplaintTemplatesService(repository, audit),
    },
    {
      provide: ComplaintSettingsService,
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) => new ComplaintSettingsService(prisma),
    },
    {
      provide: ComplaintsBoardRepository,
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) => new ComplaintsBoardRepository(prisma),
    },
    {
      provide: ComplaintsBoardService,
      inject: [ComplaintsBoardRepository, ComplaintsService],
      useFactory: (repository: ComplaintsBoardRepository, complaints: ComplaintsService) => new ComplaintsBoardService(repository, complaints),
    },
    {
      provide: SESSION_AUTH_SERVICE,
      inject: [AuthService],
      useFactory: (authService: AuthService) => authService,
    },
    SessionAuthGuard,
    SettingPermissionGuard,
    PermissionGuard,
    DynamicPermissionGuard,
    {
      provide: RbacGuard,
      inject: [Reflector, AuditService],
      useFactory: (reflector: Reflector, audit: AuditService) => new RbacGuard(reflector, audit),
    },
    CsrfGuard,
  ],
  exports: [ComplaintsService, ComplaintFormOptionsService, ComplaintTemplatesService, ComplaintSettingsService],
})
export class ComplaintsModule {}
