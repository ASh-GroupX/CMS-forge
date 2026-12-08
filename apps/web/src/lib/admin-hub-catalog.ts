import { ADMIN_SECTIONS, canAccessAdminSection } from './staff-nav-rules';
import type { StaffSessionPrincipal } from './staff-session-api';

export const ADMIN_GROUPS = {
  access: ['users', 'roles'],
  tickets: ['internalTickets', 'ticketSettings'],
  organization: ['branches'],
  system: ['templates', 'apiKeys'],
  crm: ['categories', 'sla', 'standardProblems', 'complaintTemplates', 'complaintSettings', 'bookingSettings', 'portalIntake'],
} as const;

export type AdminGroupKey = keyof typeof ADMIN_GROUPS;
export type AdminWorkspaceKey = (typeof ADMIN_GROUPS)[AdminGroupKey][number];

const sectionKeys: Record<AdminWorkspaceKey, string> = {
  users: 'admin:users', roles: 'admin:roles', branches: 'admin:branches',
  internalTickets: 'admin:internal-tickets', ticketSettings: 'admin:ticket-settings',
  templates: 'admin:notification-templates', apiKeys: 'admin:api-keys',
  categories: 'admin:categories', sla: 'admin:sla', standardProblems: 'admin:standard-problems',
  complaintTemplates: 'admin:complaint-templates', complaintSettings: 'admin:complaint-settings',
  bookingSettings: 'admin:booking-settings', portalIntake: 'admin:portal-intake',
};

export function adminHubWorkspaces(principal: StaffSessionPrincipal | null) {
  if (!principal) return [];
  return Object.entries(ADMIN_GROUPS).flatMap(([group, keys]) => keys.flatMap((key) => {
    const section = ADMIN_SECTIONS.find(({ key: sectionKey }) => sectionKey === sectionKeys[key]);
    if (!section || !canAccessAdminSection(section.key, principal.allowedNavKeys, principal.permissions, principal.roleCode, principal.viewMode)) return [];
    return [{ key, group: group as AdminGroupKey, href: section.path }];
  }));
}

export type AdminHubWorkspace = ReturnType<typeof adminHubWorkspaces>[number];
