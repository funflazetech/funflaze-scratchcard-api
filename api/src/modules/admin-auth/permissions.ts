/**
 * Admin permissions. Each admin controller names its area with @Perm('area');
 * GET needs `area.view`, anything else `area.manage` (manage includes view).
 * Super Admin's role holds '*'.
 */
export const PERMISSIONS = [
  { key: 'dashboard.view', group: 'Dashboard', label: 'See the dashboard' },
  { key: 'cards.view', group: 'Scratch cards', label: 'See card batches and sets' },
  { key: 'cards.manage', group: 'Scratch cards', label: 'Create, edit, pause cards' },
  { key: 'campaigns.view', group: 'Campaigns', label: 'See campaigns' },
  { key: 'campaigns.manage', group: 'Campaigns', label: 'Create, start, end campaigns' },
  { key: 'retailers.view', group: 'Retailers', label: 'See shops' },
  { key: 'retailers.manage', group: 'Retailers', label: 'Add, approve, suspend shops' },
  { key: 'qr.view', group: 'QR codes', label: 'See shop QR codes' },
  { key: 'qr.manage', group: 'QR codes', label: 'Generate, assign, disable QR codes' },
  { key: 'boxcodes.view', group: 'Box codes', label: 'See box codes, print labels, sales' },
  { key: 'boxcodes.manage', group: 'Box codes', label: 'Generate codes, mark printed, void' },
  { key: 'items.view', group: 'Items', label: 'See items' },
  { key: 'items.manage', group: 'Items', label: 'Add and edit items, prefixes' },
  { key: 'prizes.view', group: 'Prizes & vouchers', label: 'See prizes' },
  { key: 'prizes.manage', group: 'Prizes & vouchers', label: 'Add and edit prizes' },
  { key: 'customers.view', group: 'Customers', label: 'See customers' },
  { key: 'customers.manage', group: 'Customers', label: 'Block / unblock customers' },
  { key: 'claims.view', group: 'Claims', label: 'See claims' },
  { key: 'winners.view', group: 'Winners', label: 'See winners and addresses' },
  { key: 'winners.manage', group: 'Winners', label: 'Mark shipped / delivered / sent' },
  { key: 'users.manage', group: 'Users & roles', label: 'Manage admin users and roles' },
] as const;

export type Permission = (typeof PERMISSIONS)[number]['key'];
export const PERMISSION_KEYS: readonly string[] = PERMISSIONS.map((p) => p.key);
export const ALL = '*';

export function allows(granted: readonly string[], required: string) {
  if (granted.includes(ALL) || granted.includes(required)) return true;
  const [area, action] = required.split('.');
  return action === 'view' && granted.includes(`${area}.manage`);
}
