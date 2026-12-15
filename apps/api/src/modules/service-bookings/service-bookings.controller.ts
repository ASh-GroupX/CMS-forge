import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { SessionAuthGuard } from '../../core/auth.guard.js';
import { SettingPermission, SettingPermissionGuard } from '../../core/setting-permission.guard.js';
import { CsrfGuard } from '../../core/csrf.guard.js';
import type { AuthenticatedRequest } from '../../core/auth.guard.js';
import { ServiceBookingsService } from './service-bookings.service.js';
import { parseCreateServiceAppointmentBody } from './dto/create-service-appointment.dto.js';
import { parseUpdateServiceAppointmentBody } from './dto/update-service-appointment.dto.js';
import {
  parseUpsertCarModelBody,
  parseUpsertMaintenanceTypeBody,
  parseUpsertServiceCenterBody,
} from './dto/service-master-data.dto.js';
import { parseUpdateBranchBookingRulesBody } from './dto/service-booking-rules.dto.js';
import { UserBookingRulesService } from './user-booking-rules.service.js';
import { ServiceBookingSmsSettingsService } from './service-booking-sms-settings.service.js';
import { ServiceBookingNextAvailableService } from './service-booking-next-available.service.js';
import { parseUpsertServiceBookingLaneBody } from './dto/service-booking-lane.dto.js';
import { ServiceBookingLanesService } from './service-booking-lanes.service.js';
import { ServiceBookingClosuresService } from './service-booking-closures.service.js';
import { parseCreateServiceBookingClosureBody } from './dto/service-booking-closure.dto.js';

@Controller('service-bookings')
export class ServiceBookingsController {
  constructor(
    private readonly service: ServiceBookingsService,
    private readonly userRulesService?: UserBookingRulesService,
    private readonly smsSettingsService?: ServiceBookingSmsSettingsService,
    private readonly nextAvailableService?: ServiceBookingNextAvailableService,
    private readonly lanesService?: ServiceBookingLanesService,
    private readonly closuresService?: ServiceBookingClosuresService,
  ) {}

  @Get('centers/:centerId/closures')
  @UseGuards(SessionAuthGuard, SettingPermissionGuard)
  @SettingPermission('BOOKING_CALENDAR_MANAGE')
  listClosures(@Req() req: AuthenticatedRequest, @Param('centerId') centerId: string) {
    if (!this.closuresService || !req.principal) throw new Error('Booking closures service is unavailable');
    return this.closuresService.list(centerId, req.principal);
  }

  @Post('centers/:centerId/closures')
  @UseGuards(SessionAuthGuard, SettingPermissionGuard, CsrfGuard)
  @SettingPermission('BOOKING_CALENDAR_MANAGE')
  createClosure(@Req() req: AuthenticatedRequest, @Param('centerId') centerId: string, @Body() body: unknown) {
    if (!this.closuresService || !req.principal) throw new Error('Booking closures service is unavailable');
    return this.closuresService.create(parseCreateServiceBookingClosureBody(body, centerId), req.principal);
  }

  @Delete('centers/:centerId/closures/:id')
  @UseGuards(SessionAuthGuard, SettingPermissionGuard, CsrfGuard)
  @SettingPermission('BOOKING_CALENDAR_MANAGE')
  deleteClosure(@Req() req: AuthenticatedRequest, @Param('centerId') centerId: string, @Param('id') id: string) {
    if (!this.closuresService || !req.principal) throw new Error('Booking closures service is unavailable');
    return this.closuresService.delete(centerId, id, req.principal);
  }

  @Get('centers/:centerId/lanes')
  @UseGuards(SessionAuthGuard)
  async listBookingLanes(@Req() req: AuthenticatedRequest, @Param('centerId') centerId: string, @Query('all') all?: string) {
    if (!this.lanesService || !req.principal) throw new Error('Booking lanes service is unavailable');
    return this.lanesService.list(centerId, all === 'true', req.principal);
  }

  @Post('centers/:centerId/lanes')
  @UseGuards(SessionAuthGuard, SettingPermissionGuard, CsrfGuard)
  @SettingPermission('BOOKING_LANES_MANAGE')
  async upsertBookingLane(@Req() req: AuthenticatedRequest, @Param('centerId') centerId: string, @Body() body: unknown) {
    if (!this.lanesService || !req.principal) throw new Error('Booking lanes service is unavailable');
    return this.lanesService.upsert(parseUpsertServiceBookingLaneBody({ ...(body as object), serviceCenterId: centerId }), req.principal);
  }

  // ── Service Centers ───────────────────────────────────────────────────────
  @Get('centers')
  async listServiceCenters(@Query('all') all?: string) {
    return this.service.getServiceCenters(all !== 'true');
  }

  @Post('centers')
  @UseGuards(SessionAuthGuard)
  async upsertServiceCenter(@Body() body: unknown) {
    const dto = parseUpsertServiceCenterBody(body);
    return this.service.upsertServiceCenter(dto);
  }

  @Delete('centers/:id')
  @UseGuards(SessionAuthGuard)
  async deleteServiceCenter(@Param('id') id: string) {
    return this.service.deleteServiceCenter(id);
  }

  // ── Car Models Master Data ────────────────────────────────────────────────
  @Get(['car-models', 'master-data/car-models'])
  async listCarModels(@Query('all') all?: string) {
    return this.service.getCarModels(all !== 'true');
  }

  @Post(['car-models', 'master-data/car-models'])
  @UseGuards(SessionAuthGuard)
  async upsertCarModel(@Body() body: unknown) {
    const dto = parseUpsertCarModelBody(body);
    return this.service.upsertCarModel(dto);
  }

  @Delete(['car-models/:id', 'master-data/car-models/:id'])
  @UseGuards(SessionAuthGuard)
  async deleteCarModel(@Param('id') id: string) {
    return this.service.deleteCarModel(id);
  }

  // ── Maintenance Types Master Data ─────────────────────────────────────────
  @Get(['maintenance-types', 'master-data/maintenance-types'])
  async listMaintenanceTypes(@Query('all') all?: string) {
    return this.service.getMaintenanceTypes(all !== 'true');
  }

  @Post(['maintenance-types', 'master-data/maintenance-types'])
  @UseGuards(SessionAuthGuard)
  async upsertMaintenanceType(@Body() body: unknown) {
    const dto = parseUpsertMaintenanceTypeBody(body);
    return this.service.upsertMaintenanceType(dto);
  }

  @Delete(['maintenance-types/:id', 'master-data/maintenance-types/:id'])
  @UseGuards(SessionAuthGuard)
  async deleteMaintenanceType(@Param('id') id: string) {
    return this.service.deleteMaintenanceType(id);
  }

  // ── Booking Rules ─────────────────────────────────────────────────────────
  @Get('rules/:centerId')
  async getCenterRules(@Param('centerId') centerId: string) {
    return this.service.getBranchRules(centerId);
  }

  @Put('rules/:centerId')
  @UseGuards(SessionAuthGuard)
  async updateCenterRules(@Param('centerId') centerId: string, @Body() body: any) {
    const rules = Array.isArray(body?.rules) ? body.rules : (Array.isArray(body) ? body : []);
    return this.service.updateBranchRules(centerId, rules);
  }

  @Post('rules/:centerId/init-week')
  @UseGuards(SessionAuthGuard)
  async initWeekRules(@Param('centerId') centerId: string) {
    return this.service.initWeekRules(centerId);
  }

  @Get('rules')
  async getBranchRules(@Query('branchId') branchId: string) {
    if (!branchId) return [];
    return this.service.getBranchRules(branchId);
  }

  @Put('rules')
  @UseGuards(SessionAuthGuard)
  async updateBranchRules(@Body() body: unknown) {
    const dto = parseUpdateBranchBookingRulesBody(body);
    return this.service.updateBranchRules(dto.branchId, dto.rules);
  }

  // ── Slot Availability ─────────────────────────────────────────────────────
  @Get('next-available')
  @UseGuards(SessionAuthGuard)
  async nextAvailable(@Req() req: AuthenticatedRequest, @Query('branchId') branchId?: string) {
    if (!this.nextAvailableService) throw new Error('Next available service is unavailable');
    return this.nextAvailableService.nextThree(branchId, req.principal?.userId, req.principal?.roleCode);
  }

  @Get(['slots-availability', 'availability'])
  async getSlotAvailability(
    @Query('branchId') branchId: string,
    @Query('date') date: string,
    @Query('bookingLaneId') bookingLaneId?: string,
  ) {
    if (!branchId || !date) {
      return { error: 'branchId and date are required' };
    }
    return this.service.getSlotAvailability(branchId, date, bookingLaneId);
  }

  // ── Appointments ──────────────────────────────────────────────────────────
  // ── User Booking Rules ────────────────────────────────────────────────────
  @Get('my-rules')
  @UseGuards(SessionAuthGuard)
  async getMyRules(@Req() req: AuthenticatedRequest) {
    const userId = req.principal?.userId ?? '';
    const roleCode = req.principal?.roleCode;
    return this.userRulesService?.getUserBookingRule(userId, roleCode) ?? {
      userId, canViewBookings: true, canCreateBookings: true, canRescheduleBookings: true,
      canChangeStatus: true, canCancelBookings: true, canManageSettings: roleCode === 'ADMIN',
    };
  }

  @Get('settings/users-rules')
  @UseGuards(SessionAuthGuard)
  async getAllUsersRules(@Req() req: AuthenticatedRequest) {
    if (!this.userRulesService) return [];
    return this.userRulesService.getAllUsersBookingRules(req.principal);
  }

  @Get('settings/users/:userId/rules')
  @UseGuards(SessionAuthGuard)
  async getUserRules(@Param('userId') userId: string, @Req() req: AuthenticatedRequest) {
    return this.userRulesService?.getUserBookingRule(userId, req.principal?.roleCode) ?? {
      userId, canViewBookings: true, canCreateBookings: true, canRescheduleBookings: true,
      canChangeStatus: true, canCancelBookings: true, canManageSettings: false,
    };
  }

  @Put('settings/users/:userId/rules')
  @UseGuards(SessionAuthGuard)
  async updateUserRules(@Param('userId') userId: string, @Req() req: AuthenticatedRequest, @Body() body: any) {
    if (!this.userRulesService) return { success: false };
    return this.userRulesService.updateUserBookingRule(userId, body, req.principal);
  }

  @Get('settings/sms-reminder')
  @UseGuards(SessionAuthGuard)
  async getSmsReminderSettings(@Req() req: AuthenticatedRequest) {
    if (!this.smsSettingsService) throw new Error('SMS reminder settings service is unavailable');
    return this.smsSettingsService.read(req.principal?.userId ?? null, req.principal?.roleCode, req.principal?.permissions);
  }

  @Put('settings/sms-reminder')
  @UseGuards(SessionAuthGuard, CsrfGuard)
  async updateSmsReminderSettings(@Req() req: AuthenticatedRequest, @Body() body: unknown) {
    if (!this.smsSettingsService) throw new Error('SMS reminder settings service is unavailable');
    return this.smsSettingsService.update(body, req.principal?.userId ?? null, req.principal?.roleCode, req.principal?.permissions);
  }

  // ── Appointments ──────────────────────────────────────────────────────────
  @Get(['appointments', ''])
  @UseGuards(SessionAuthGuard)
  async listAppointments(
    @Req() req: AuthenticatedRequest,
    @Query('branchId') branchId?: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
    @Query('status') status?: string,
  ) {
    return this.service.listAppointments({ branchId, fromDate, toDate, status }, req.principal?.userId, req.principal?.roleCode);
  }

  @Post(['appointments', ''])
  @UseGuards(SessionAuthGuard, CsrfGuard)
  async createAppointment(@Req() req: AuthenticatedRequest, @Body() body: unknown) {
    const dto = parseCreateServiceAppointmentBody(body);
    return this.service.createAppointment(dto, req.principal?.userId ?? null, req.principal?.roleCode);
  }

  @Get('appointments/:id/history')
  @UseGuards(SessionAuthGuard)
  async getAppointmentHistoryPath(@Param('id') id: string) {
    return this.service.getAppointmentHistory(id);
  }

  @Get('appointments/:id')
  @UseGuards(SessionAuthGuard)
  async getAppointmentPath(@Param('id') id: string) {
    return this.service.getAppointment(id);
  }

  @Patch('appointments/:id')
  @UseGuards(SessionAuthGuard, CsrfGuard)
  async updateAppointmentPath(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const dto = parseUpdateServiceAppointmentBody(body);
    return this.service.updateAppointment(id, dto, req.principal?.userId ?? null, req.principal?.roleCode);
  }

  // ── Fallback Parameterized Routes (must be last to prevent shadowing) ──────
  @Get(':id/history')
  @UseGuards(SessionAuthGuard)
  async getAppointmentHistory(@Param('id') id: string) {
    return this.service.getAppointmentHistory(id);
  }

  @Get(':id')
  @UseGuards(SessionAuthGuard)
  async getAppointment(@Param('id') id: string) {
    return this.service.getAppointment(id);
  }

  @Patch(':id')
  @UseGuards(SessionAuthGuard, CsrfGuard)
  async updateAppointment(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const dto = parseUpdateServiceAppointmentBody(body);
    const actorId = req.principal?.userId ?? null;
    return this.service.updateAppointment(id, dto, actorId, req.principal?.roleCode);
  }
}
