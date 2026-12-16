import { applyDecorators, CanActivate, ExecutionContext, Inject, Injectable, UseGuards } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuditService } from '../../core/audit.service.js';
import { SessionAuthGuard } from '../../core/auth.guard.js';
import { denySetting, requirePrincipal, SettingPermission, settingRuleAllows, settingRuleFor } from '../../core/setting-permission.guard.js';
import { UserBookingRulesService } from './user-booking-rules.service.js';

/**
 * Service Booking Settings routes: ADMIN, a role holding the route's permission, a user an
 * admin gave the Service Booking Settings page, or a user whose own booking rule allows
 * managing settings. Everyone else is denied and the denial is audited.
 */
@Injectable()
export class BookingSettingsGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(AuditService) private readonly auditService: AuditService,
    @Inject(UserBookingRulesService) private readonly userRules: UserBookingRulesService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { request, principal } = requirePrincipal(context);
    const rule = settingRuleFor(this.reflector, context);
    if (!rule || settingRuleAllows(principal, rule)) return true;
    const own = await this.userRules.getUserBookingRule(principal.userId, principal.roleCode);
    if (own.canManageSettings) return true;
    return denySetting(this.auditService, request, context, rule);
  }
}

/** Session plus Service Booking Settings access (BOOKING_SETTINGS_MANAGE). */
export function BookingSettingsWrite(): MethodDecorator {
  return applyDecorators(UseGuards(SessionAuthGuard, BookingSettingsGuard), SettingPermission('BOOKING_SETTINGS_MANAGE', 'admin:booking-settings'));
}
