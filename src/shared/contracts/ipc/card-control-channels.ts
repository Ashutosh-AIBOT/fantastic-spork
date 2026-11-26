/** IPC channels added for the Profile Home command center: agent tools and approvals, Protected Items / the Cosmic trash, the Toolkit. */
export const CardControlChannels = {
  CardControlTools: 'card-control:tools',
  CardControlApprovals: 'card-control:approvals',
  CardControlDecide: 'card-control:decide',
  ProtectionList: 'protection:list',
  ProtectionAdd: 'protection:add',
  ProtectionRemove: 'protection:remove',
  TrashList: 'protection:trash-list',
  TrashRestore: 'protection:trash-restore',
  TrashPurge: 'protection:trash-purge',
  LaptopToolkit: 'laptop:toolkit',
  ActivityAppend: 'activity:append',
  ActivityRead: 'activity:read',
  ActivityCards: 'activity:cards',
  ActivityCombined: 'activity:combined',
  ActivityExport: 'activity:export'
} as const
