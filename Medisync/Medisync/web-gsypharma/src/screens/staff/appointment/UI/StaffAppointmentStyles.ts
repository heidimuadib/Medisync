// Appointment status labels. Status is plain text everywhere in the staff
// appointments screens (spec §4.17): no per-status colour, no icon tile.
// The old STATUS_CONFIG carried a colour, a tinted background, and an icon
// name per status; those are deleted, not re-coloured.
export const STATUS_CONFIG: Record<string, { label: string }> = {
  PENDING:   { label: 'Pending' },
  APPROVED:  { label: 'Approved' },
  COMPLETED: { label: 'Completed' },
  CANCELLED: { label: 'Cancelled' },
  NO_SHOW:   { label: 'No Show' },
  REJECTED:  { label: 'Rejected' },
};
