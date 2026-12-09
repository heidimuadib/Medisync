export interface QueueEntry {
  id: string;
  queueNumber: number;
  status: string;
  type: string;
  reasonForVisit?: string;
  checkInTime?: string;
  consultationStartTime?: string;
  consultationEndTime?: string;
  createdAt: string;
  patient: {
    firstName: string;
    lastName: string;
    email?: string;
    phone?: string;
    dateOfBirth?: string;
    gender?: string;
    address?: string;
    relationshipToUser?: string;
  };
  doctor: {
    firstName: string;
    lastName: string;
    specialization?: string;
  };
}

// Status is plain text everywhere in the staff queue (spec §4.16): no
// per-status colour, no glow. The old STATUS_COLORS map (including purple
// for CALLING) is deleted, not re-coloured.
