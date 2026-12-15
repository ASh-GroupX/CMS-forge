import { CanActivate, ExecutionContext, HttpStatus, Inject, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuditService } from './audit.service.js';
import { permissionDenyAudit, type AuthenticatedRequest } from './auth.guard.js';
import { AppException } from './http-kernel.js';

const SETTING_PERMISSION_KEY = 'cms:auto:setting-permission';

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

/** Marks an admin hub settings route: ADMIN, or a role holding this permission. */
export function SettingPermission(permission: string): MethodDecorator & ClassDecorator {
  return SetMetadata(SETTING_PERMISSION_KEY, permission);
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
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const principal = request.principal;
    if (!principal) {
      throw new AppException('AUTH_INVALID_CREDENTIALS', 'Invalid credentials', HttpStatus.UNAUTHORIZED);
    }

    const permission = this.reflector.getAllAndOverride<string>(SETTING_PERMISSION_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!permission || canManageSetting(principal, permission)) return true;

    await this.auditService.record(permissionDenyAudit(request, context, [permission]));
    throw new AppException('RBAC_FORBIDDEN', 'Forbidden', HttpStatus.FORBIDDEN);
  }
}
