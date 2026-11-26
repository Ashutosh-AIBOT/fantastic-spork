/** IPC channels of card control (agent tools, the approvals the person decides) and of Protected Items / the Cosmic trash. */
export const CardControlChannels = {
  CardControlTools: 'card-control:tools',
  CardControlApprovals: 'card-control:approvals',
  CardControlDecide: 'card-control:decide',
  ProtectionList: 'protection:list',
  ProtectionAdd: 'protection:add',
  ProtectionRemove: 'protection:remove',
  TrashList: 'protection:trash-list',
  TrashRestore: 'protection:trash-restore',
  TrashPurge: 'protection:trash-purge'
} as const
