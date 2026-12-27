export const PERMISSION_LIST = [
  {
    key: 'viewUsers',
    label: 'View App Users',
    description: 'Browse and search dating app user profiles.',
  },
  {
    key: 'verifyUsers',
    label: 'Verify Users',
    description: 'Approve/reject selfie verifications and toggle verified badge.',
  },
  {
    key: 'flagUsers',
    label: 'Flag Users',
    description: 'Flag suspicious profiles for follow-up review.',
  },
  {
    key: 'blockUsers',
    label: 'Block / Suspend Users',
    description: 'Block, suspend, or unblock/reactivate user accounts.',
  },
  {
    key: 'deleteUsers',
    label: 'Delete Users Permanently',
    description: 'Allow permanent deletion of dating app user accounts.',
  },
  {
    key: 'viewReports',
    label: 'View Reports & Safety',
    description: 'Open and inspect user reports and block logs.',
  },
  {
    key: 'resolveReports',
    label: 'Resolve / Dismiss Reports',
    description: 'Dismiss false reports or resolve with a warning.',
  },
  {
    key: 'viewCalls',
    label: 'View Call Logs',
    description: 'Access Agora audio and video call history.',
  },
  {
    key: 'viewPackages',
    label: 'View Packages & Plans',
    description: 'View subscription plans, pricing, and feature matrix.',
  },
  {
    key: 'managePackages',
    label: 'Manage Packages & Plans',
    description: 'Create, edit pricing, toggle, or delete subscription packages.',
  },
  {
    key: 'viewEarnings',
    label: 'View Earnings & Revenue',
    description: 'Access total subscription earnings and transaction history.',
  },
  {
    key: 'viewSettings',
    label: 'View Settings (Read-Only)',
    description: 'View platform settings (only Super Admin can edit).',
  },
];

export const DEFAULT_MODERATOR_PERMISSIONS = {
  viewUsers: true,
  verifyUsers: true,
  flagUsers: true,
  blockUsers: true,
  deleteUsers: false,
  viewReports: true,
  resolveReports: true,
  viewCalls: true,
  viewPackages: true,
  managePackages: false,
  viewEarnings: false,
  viewSettings: false,
};

export const ALL_TRUE_PERMISSIONS = PERMISSION_LIST.reduce((acc, p) => {
  acc[p.key] = true;
  return acc;
}, {});

export function countEnabledPermissions(permissions) {
  if (!permissions) return 0;
  return PERMISSION_LIST.filter((p) => Boolean(permissions[p.key])).length;
}
