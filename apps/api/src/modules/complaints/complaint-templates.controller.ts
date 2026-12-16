import { Controller, Get, Post, Put, Delete, Body, Param, Req, UseGuards } from '@nestjs/common';
import { ComplaintTemplatesService } from './complaint-templates.service.js';
import { parseCreateComplaintTemplateBody, parseUpdateComplaintTemplateBody } from './dto/complaint-template.dto.js';
import { SessionAuthGuard, type AuthenticatedRequest } from '../../core/auth.guard.js';
import { SettingPermission, SettingPermissionGuard } from '../../core/setting-permission.guard.js';

@Controller('department-complaint-templates')
@UseGuards(SessionAuthGuard)
export class ComplaintTemplatesController {
  constructor(private readonly templatesService: ComplaintTemplatesService) {}

  @Get('department/:departmentId')
  async list(@Param('departmentId') departmentId: string) {
    return this.templatesService.list(departmentId);
  }

  @Post('department/:departmentId')
  @UseGuards(SettingPermissionGuard)
  @SettingPermission('MASTER_DATA_MANAGE', 'admin:complaint-templates')
  async create(
    @Param('departmentId') departmentId: string,
    @Req() req: AuthenticatedRequest,
    @Body() body: unknown
  ) {
    const input = parseCreateComplaintTemplateBody(body);
    const actorId = req.principal?.userId ?? null;
    return this.templatesService.create(departmentId, actorId, input);
  }

  @Put(':id')
  @UseGuards(SettingPermissionGuard)
  @SettingPermission('MASTER_DATA_MANAGE', 'admin:complaint-templates')
  async update(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
    @Body() body: unknown
  ) {
    const input = parseUpdateComplaintTemplateBody(body);
    const actorId = req.principal?.userId ?? null;
    return this.templatesService.update(id, actorId, input);
  }

  @Delete(':id')
  @UseGuards(SettingPermissionGuard)
  @SettingPermission('MASTER_DATA_MANAGE', 'admin:complaint-templates')
  async delete(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest
  ) {
    const actorId = req.principal?.userId ?? null;
    return this.templatesService.delete(id, actorId);
  }

  @Get(':id')
  async getDetail(@Param('id') id: string) {
    return this.templatesService.getDetail(id);
  }
}
