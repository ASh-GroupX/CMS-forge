import { CanActivate, ExecutionContext, HttpStatus, Inject, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuditService } from './audit.service.js';
import { permissionDenyAudit, type AuthenticatedRequest, type StaffPrincipal } from './auth.guard.js';
import { AppException } from './http-kernel.js';

export const SETTING_PERMISSION_KEY = 'cms:auto:setting-permission';

export type SettingRule = {
  permission: string;
  /** Admin hub page key. Users an admin explicitly gave this page keep access, as they had before it was locked. */
  navKey?: string;
};

/**
 * Admin hub settings check: the ADMIN role keeps full access, and any other role
 * gets the action only when it holds the named permission from its server session.
 */
export function canManageSetting(
  principal: { roleCode?: string | null; permissions?: readonly string[] | null } | null | undefined,
  permission: string,
): boolean {
  if (!principal) return false;
  return principal.roleCode === 'ADMIN' || Boolean(principal.permissions?.includes(permission));
}

/** Mirrors the Admin hub page rule: the page key itself, or "admin" with no specific admin pages chosen. */
export function navGrantsAdminPage(allowedNavKeys: readonly string[] | null | undefined, navKey: string): boolean {
  if (!allowedNavKeys?.length) return false;
  if (allowedNavKeys.includes(navKey)) return true;
  return allowedNavKeys.includes('admin') && !allowedNavKeys.some((key) => key.startsWith('admin:'));
}

export function settingRuleAllows(principal: StaffPrincipal, rule: SettingRule): boolean {
  return canManageSetting(principal, rule.permission) || Boolean(rule.navKey && navGrantsAdminPage(principal.allowedNavKeys, rule.navKey));
}

/** Marks an admin hub settings route: ADMIN, or a role holding this permission. */
export function SettingPermission(permission: string, navKey?: string): MethodDecorator & ClassDecorator {
  return SetMetadata(SETTING_PERMISSION_KEY, navKey ? { permission, navKey } : { permission });
}

export function settingRuleFor(reflector: Reflector, context: ExecutionContext): SettingRule | undefined {
  return reflector.getAllAndOverride<SettingRule>(SETTING_PERMISSION_KEY, [context.getHandler(), context.getClass()]);
}

export function requirePrincipal(context: ExecutionContext): { request: AuthenticatedRequest; principal: StaffPrincipal } {
  const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
  if (!request.principal) {
    throw new AppException('AUTH_INVALID_CREDENTIALS', 'Invalid credentials', HttpStatus.UNAUTHORIZED);
  }
  return { request, principal: request.principal };
}

export async function denySetting(audit: AuditService, request: AuthenticatedRequest, context: ExecutionContext, rule: SettingRule): Promise<never> {
  await audit.record(permissionDenyAudit(request, context, [rule.permission]));
  throw new AppException('RBAC_FORBIDDEN', 'Forbidden', HttpStatus.FORBIDDEN);
}

@Injectable()
export class SettingPermissionGuard implements CanActivate {
  constructor(
    @Inject(Reflector)
    private readonly reflector: Reflector,
    @Inject(AuditService)
    private readonly auditService: AuditService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { request, principal } = requirePrincipal(context);
    const rule = settingRuleFor(this.reflector, context);
    if (!rule || settingRuleAllows(principal, rule)) return true;
    return denySetting(this.auditService, request, context, rule);
  }
}
