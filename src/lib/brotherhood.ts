type Group = { approvedUrl?: unknown; approvedDisplayName?: unknown; action?: unknown };
/** The invitation is an exact public destination confirmed by the edition. */
export function invitation(group: Group | null | undefined) {
  if (group?.approvedUrl !== 'https://t.me/solarity_brotherhood' ||
      group.approvedDisplayName !== 'Solarity Brotherhood' || group.action !== 'Join on Telegram') return null;
  return { href: group.approvedUrl, name: group.approvedDisplayName, action: group.action };
}
