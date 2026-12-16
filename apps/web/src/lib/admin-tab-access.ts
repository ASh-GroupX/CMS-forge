// Which Admin hub tabs a signed-in user can use. Mirrors the server checks so a role only
// sees the tabs its permissions allow; the server still enforces every action.
type Principal = { roleCode?: string | null | undefined; permissions?: readonly string[] | null | undefined; allowedNavKeys?: readonly string[] | null | undefined } | null | undefined;

export const BOOKING_SETTINGS_TABS = ['closures', 'lanes', 'hours', 'sms-reminder', 'cars', 'maintenance', 'centers', 'user-rules', 'import-notes', 'import-periodic', 'import-irbid-periodic'] as const;
export type BookingSettingsTab = (typeof BOOKING_SETTINGS_TABS)[number];
export const TICKET_SETTINGS_TABS = ['waiting', 'resolution', 'reject', 'close', 'routing'] as const;
export type TicketSettingsTab = (typeof TICKET_SETTINGS_TABS)[number];
export type InternalTicketsAdminTab = 'fields' | 'rules';

function can(principal: Principal, permission: string): boolean {
  return principal?.roleCode === 'ADMIN' || Boolean(principal?.permissions?.includes(permission));
}

function pageGranted(principal: Principal, navKey: string): boolean {
  const keys = principal?.allowedNavKeys ?? [];
  if (keys.includes(navKey)) return true;
  return keys.includes('admin') && !keys.some((key) => key.startsWith('admin:'));
}

/** `ownRuleManagesSettings` is the user's own booking rule "manage settings" switch. */
export function bookingSettingsTabs(principal: Principal, ownRuleManagesSettings: boolean): BookingSettingsTab[] {
  const general = can(principal, 'BOOKING_SETTINGS_MANAGE') || pageGranted(principal, 'admin:booking-settings') || ownRuleManagesSettings;
  const allowed: Record<BookingSettingsTab, boolean> = {
    closures: can(principal, 'BOOKING_CALENDAR_MANAGE'),
    lanes: can(principal, 'BOOKING_LANES_MANAGE'),
    hours: general, cars: general, maintenance: general, centers: general,
    'import-notes': general, 'import-periodic': general, 'import-irbid-periodic': general,
    'sms-reminder': can(principal, 'BOOKING_SMS_MANAGE') || ownRuleManagesSettings,
    'user-rules': can(principal, 'BOOKING_USER_RULES_MANAGE') || ownRuleManagesSettings,
  };
  return BOOKING_SETTINGS_TABS.filter((tab) => allowed[tab]);
}

export function ticketSettingsTabs(principal: Principal): TicketSettingsTab[] {
  const reasons = can(principal, 'TICKET_REASONS_MANAGE');
  return TICKET_SETTINGS_TABS.filter((tab) => (tab === 'routing' ? can(principal, 'TICKET_ROUTING_MANAGE') : reasons));
}

export function internalTicketsAdminTabs(principal: Principal): InternalTicketsAdminTab[] {
  return [
    ...(can(principal, 'TICKET_FIELDS_MANAGE') ? ['fields' as const] : []),
    ...(can(principal, 'TICKET_USER_RULES_MANAGE') ? ['rules' as const] : []),
  ];
}
