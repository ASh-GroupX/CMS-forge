import { Controller, Post, Get, Put, Delete, Body, Param, Query, Req, Res, UseGuards, HttpCode } from '@nestjs/common';
import * as path from 'node:path';
import { SessionAuthGuard } from '../../core/auth.guard.js';
import type { AuthenticatedRequest } from '../../core/auth.guard.js';
import { AppException } from '../../core/http-kernel.js';
import { isPublicHttpUrl } from '../attachments/attachment-storage.port.js';
import { InternalTicketsService } from './internal-tickets.service.js';
import { CreateInternalTicketDto } from './dto/create-internal-ticket.dto.js';
import { TransferTicketDto, AssignTicketDto, ResolveTicketDto, WaitTicketDto, RejectTicketDto } from './dto/update-internal-ticket.dto.js';

@UseGuards(SessionAuthGuard)
@Controller('internal-tickets')
export class InternalTicketsController {
  constructor(private readonly service: InternalTicketsService) {}
  @Post()
  async create(@Req() req: AuthenticatedRequest, @Body() dto: CreateInternalTicketDto) {
    return this.service.create(req.principal, dto);
  }
  @Get()
  async getMyTickets(@Req() req: AuthenticatedRequest) {
    const departmentId = req.principal?.departmentId;
    const userId = req.principal?.userId;
    if (!departmentId || !userId) return [];
    const tickets = await this.service.getMyTickets(departmentId, userId, req.principal?.roleCode);
    return tickets;
  }
  @Get('settings/reasons/:type')
  async getSettingsReasons(@Param('type') type: string, @Query('departmentId') departmentId: string, @Req() req: AuthenticatedRequest) {
    return this.service.getSettingsReasons(type, departmentId, req.principal);
  }
  @Post('settings/reasons/:type')
  async createSettingsReason(@Param('type') type: string, @Req() req: AuthenticatedRequest, @Body() dto: any) {
    return this.service.createSettingsReason(type, dto, req.principal);
  }
  @Put('settings/reasons/:type/:id')
  async updateSettingsReason(@Param('type') type: string, @Param('id') id: string, @Req() req: AuthenticatedRequest, @Body() dto: any) {
    return this.service.updateSettingsReason(type, id, dto, req.principal);
  }
  @Delete('settings/reasons/:type/:id')
  async deleteSettingsReason(@Param('type') type: string, @Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.service.deleteSettingsReason(type, id, req.principal);
  }
  @Get('settings/routing/:departmentId')
  async getSettingsRouting(@Param('departmentId') departmentId: string, @Req() req: AuthenticatedRequest) {
    return this.service.getSettingsRouting(departmentId, req.principal);
  }
  @Put('settings/routing/:departmentId')
  async updateSettingsRouting(@Param('departmentId') departmentId: string, @Req() req: AuthenticatedRequest, @Body() dto: any) {
    return this.service.updateSettingsRouting(departmentId, dto, req.principal);
  }

  @Get('settings/departments/:departmentId/fields')
  async getDepartmentFields(@Param('departmentId') departmentId: string, @Req() req: AuthenticatedRequest) {
    return this.service.getDepartmentFields(departmentId, req.principal);
  }

  @Put('settings/departments/:departmentId/config')
  async updateDepartmentFormConfig(@Param('departmentId') departmentId: string, @Req() req: AuthenticatedRequest, @Body() dto: any) {
    return this.service.updateDepartmentFormConfig(departmentId, dto, req.principal);
  }

  @Post('settings/departments/:departmentId/custom-fields')
  async createDepartmentCustomField(@Param('departmentId') departmentId: string, @Req() req: AuthenticatedRequest, @Body() dto: any) {
    return this.service.createDepartmentCustomField(departmentId, dto, req.principal);
  }

  @Put('settings/departments/:departmentId/custom-fields/:fieldId')
  async updateDepartmentCustomField(
    @Param('departmentId') departmentId: string,
    @Param('fieldId') fieldId: string,
    @Req() req: AuthenticatedRequest,
    @Body() dto: any,
  ) {
    return this.service.updateDepartmentCustomField(departmentId, fieldId, dto, req.principal);
  }

  @Delete('settings/departments/:departmentId/custom-fields/:fieldId')
  async deleteDepartmentCustomField(
    @Param('departmentId') departmentId: string,
    @Param('fieldId') fieldId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.service.deleteDepartmentCustomField(departmentId, fieldId, req.principal);
  }

  @Get('settings/users/:userId/rules')
  async getUserTicketRules(@Param('userId') userId: string, @Req() req: AuthenticatedRequest) {
    return this.service.getUserTicketRules(userId, req.principal);
  }

  @Put('settings/users/:userId/rules')
  async updateUserTicketRules(@Param('userId') userId: string, @Req() req: AuthenticatedRequest, @Body() dto: any) {
    return this.service.updateUserTicketRules(userId, dto, req.principal);
  }

  @Get('settings/users-rules')
  async getAllUsersRules(@Req() req: AuthenticatedRequest) {
    return this.service.getAllUsersRules(req.principal);
  }

  @Get('options')
  async getOptions(@Req() req: AuthenticatedRequest) {
    return this.service.getFormOptions(req.principal);
  }

  @Post('phone-duplicates')
  @HttpCode(200)
  async phoneDuplicates(@Req() req: AuthenticatedRequest, @Body() dto: { departmentId: string; fieldId: string; phone: string }) {
    return this.service.findPhoneDuplicates(req.principal, dto);
  }

  @Get('team-workload')
  async getTeamWorkload(
    @Req() req: AuthenticatedRequest,
    @Query('filterType') filterType?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
    @Query('categoryId') categoryId?: string,
    @Query('severity') severity?: string,
  ) {
    const filters: any = {};
    if (filterType !== undefined) filters.filterType = filterType;
    if (dateFrom !== undefined) filters.dateFrom = dateFrom;
    if (dateTo !== undefined) filters.dateTo = dateTo;
    if (categoryId !== undefined) filters.categoryId = categoryId;
    if (severity !== undefined) filters.severity = severity;
    return this.service.getTeamWorkload(req.principal, filters);
  }

  @Get('employee/:employeeId')
  async getEmployeeTickets(@Param('employeeId') employeeId: string, @Req() req: AuthenticatedRequest) {
    if (req.principal?.roleCode === 'INTERNAL_OFFICER' && employeeId !== req.principal.userId) {
      throw new AppException('RBAC_FORBIDDEN', 'Forbidden', 403);
    }
    return this.service.getEmployeeTickets(employeeId, req.principal);
  }

  @Get('department/:departmentId')
  async getDepartmentTickets(@Param('departmentId') departmentId: string, @Req() req: AuthenticatedRequest) {
    if (req.principal?.roleCode === 'INTERNAL_OFFICER') {
      throw new AppException('RBAC_FORBIDDEN', 'Forbidden', 403);
    }
    if (req.principal?.roleCode !== 'ADMIN') {
      if (departmentId !== req.principal?.departmentId) {
        throw new AppException('RBAC_FORBIDDEN', 'Access to another department tickets is forbidden', 403);
      }
    }
    return this.service.getDepartmentTickets(departmentId);
  }

  @Get(':id')
  async getTicket(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.service.getTicket(id, req.principal);
  }

  @Post(':id/transfer')
  async transfer(@Param('id') id: string, @Req() req: AuthenticatedRequest, @Body() dto: TransferTicketDto) {
    const userId = req.principal!.userId;
    return this.service.transfer(id, userId, dto);
  }

  @Post(':id/assign')
  async assign(@Param('id') id: string, @Req() req: AuthenticatedRequest, @Body() dto: AssignTicketDto) {
    const managerId = req.principal!.userId;
    return this.service.assign(id, managerId, dto);
  }

  @Post(':id/resolve')
  async resolve(@Param('id') id: string, @Req() req: AuthenticatedRequest, @Body() dto: ResolveTicketDto) {
    const employeeId = req.principal!.userId;
    return this.service.resolve(id, employeeId, dto);
  }

  @Post(':id/accept')
  async accept(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    const employeeId = req.principal!.userId;
    return this.service.acceptTicket(id, employeeId);
  }

  @Post(':id/wait')
  async wait(@Param('id') id: string, @Req() req: AuthenticatedRequest, @Body() dto: WaitTicketDto) {
    const employeeId = req.principal!.userId;
    return this.service.wait(id, employeeId, dto);
  }

  @Post(':id/approve')
  async approve(@Param('id') id: string, @Req() req: AuthenticatedRequest, @Body() dto: { rating?: number, feedback?: string }) {
    const managerId = req.principal!.userId;
    return this.service.approve(id, managerId, dto, req.principal);
  }

  @Post(':id/reject')
  async reject(@Param('id') id: string, @Req() req: AuthenticatedRequest, @Body() dto: RejectTicketDto) {
    const managerId = req.principal!.userId;
    return this.service.reject(id, managerId, dto, req.principal);
  }

  @Post(':id/approve-request')
  async approveRequest(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    const managerId = req.principal!.userId;
    return this.service.approveRequest(id, managerId);
  }

  @Post(':id/reopen')
  async reopen(@Param('id') id: string, @Body() dto: { reason?: string }, @Req() req: AuthenticatedRequest) {
    const userId = req.principal!.userId;
    return this.service.reopen(id, userId, req.principal, dto?.reason);
  }

  @Post(':id/resubmit')
  async resubmit(@Param('id') id: string, @Body() dto: { reason?: string }, @Req() req: AuthenticatedRequest) {
    const userId = req.principal!.userId;
    return this.service.resubmit(id, userId, dto.reason);
  }

  @Post(':id/assign-team')
  async assignToTeam(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    const managerId = req.principal!.userId;
    return this.service.assignToTeam(id, managerId);
  }

  @Delete(':id')
  async deleteTicket(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    if (req.principal?.roleCode !== 'ADMIN') {
      throw new AppException('RBAC_FORBIDDEN', 'Only ADMIN can delete tickets', 403);
    }
    return this.service.deleteTicket(id);
  }

  @Get(':id/attachments/:attachmentId/download')
  async downloadAttachment(
    @Param('id') id: string,
    @Param('attachmentId') attachmentId: string,
    @Query('redirect') redirect: string | undefined,
    @Res() res: any,
    @Req() req: AuthenticatedRequest,
  ) {
    await this.service.getTicket(id, req.principal);
    const fileData = await this.service.getAttachmentFile(id, attachmentId);
    let filename = fileData.attachment.fileName || 'attachment';
    if (!path.extname(filename)) {
      const ct = (fileData.attachment.contentType || '').toLowerCase();
      if (ct.includes('jpeg') || ct.includes('jpg')) filename += '.jpg';
      else if (ct.includes('png')) filename += '.png';
      else if (ct.includes('webp')) filename += '.webp';
      else if (ct.includes('pdf')) filename += '.pdf';
      else filename += '.jpg';
    }

    if (fileData.file) {
      res.setHeader('Content-Type', fileData.attachment.contentType || 'image/jpeg');
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
      res.setHeader('Cache-Control', 'private, no-store');
      return res.send(fileData.file.bytes);
    }

    const result = await this.service.downloadAttachment(id, attachmentId);
    if (redirect === '1' || redirect === 'true') {
      const target = isPublicHttpUrl(result.url) ? result.url : `/api/attachments/raw/${encodeURIComponent(fileData.attachment.storageKey)}`;
      return res.redirect(target);
    }
    return res.json(result);
  }

  @Get(':id/notes/:noteId/attachments/:attachmentId/download')
  async downloadNoteAttachment(
    @Param('id') id: string,
    @Param('noteId') noteId: string,
    @Param('attachmentId') attachmentId: string,
    @Query('redirect') redirect: string | undefined,
    @Res() res: any,
    @Req() req: AuthenticatedRequest,
  ) {
    await this.service.getTicket(id, req.principal);
    const fileData = await this.service.getNoteAttachmentFile(id, noteId, attachmentId);
    let filename = fileData.attachment.fileName || 'attachment';
    if (!path.extname(filename)) {
      const ct = (fileData.attachment.contentType || '').toLowerCase();
      if (ct.includes('jpeg') || ct.includes('jpg')) filename += '.jpg';
      else if (ct.includes('png')) filename += '.png';
      else if (ct.includes('webp')) filename += '.webp';
      else if (ct.includes('pdf')) filename += '.pdf';
      else filename += '.jpg';
    }

    if (fileData.file) {
      res.setHeader('Content-Type', fileData.attachment.contentType || 'image/jpeg');
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
      res.setHeader('Cache-Control', 'private, no-store');
      return res.send(fileData.file.bytes);
    }

    const result = await this.service.downloadNoteAttachment(id, noteId, attachmentId);
    if (redirect === '1' || redirect === 'true') {
      const target = isPublicHttpUrl(result.url) ? result.url : `/api/attachments/raw/${encodeURIComponent(fileData.attachment.storageKey)}`;
      return res.redirect(target);
    }
    return res.json(result);
  }
}
