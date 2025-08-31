import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchPatientAppointments } from '../../../../services/patientService';

export interface NextAppointmentInfo {
  exists: boolean;
  appointmentId?: string;
  doctorUserId?: string;
  doctorName?: string;
  scheduledAt?: string; // ISO string or YYYY-MM-DD + time
  readableTime?: string; // e.g., 2:30 PM
  withinCheckInWindow: boolean;
}

function toISO(dateStr?: string, timeStr?: string): string | undefined {
  if (!dateStr || !timeStr) return undefined;
  // Assume dateStr is YYYY-MM-DD and timeStr is HH:mm
  try {
    const iso = new Date(`${dateStr}T${timeStr}:00`).toISOString();
    return iso;
  } catch {
    return undefined;
  }
}

export function useNextAppointment(checkInWindowMinutes: number = 30) {
  const [info, setInfo] = useState<NextAppointmentInfo>({ exists: false, withinCheckInWindow: false });
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      const appts = await fetchPatientAppointments();
      const list = Array.isArray(appts) ? appts : [];
      // Normalize: try common fields
      const normalized = list.map((a: any) => {
        const date = a.appointment_date || a.date || a.appointmentDate;
        const time = a.appointment_time || a.time || a.appointmentTime;
        const iso = a.scheduledAt || toISO(date, time);
        return {
          id: a.id || a.appointmentId,
          doctorUserId: a.doctor_user_id || a.doctorUserId,
          doctorName: a.doctor_name || a.doctorName,
          iso,
        } as { id?: string; doctorUserId?: string; doctorName?: string; iso?: string };
      }).filter(a => !!a.iso);

      const now = Date.now();
      const upcoming = normalized
        .map(a => ({ ...a, ts: a.iso ? Date.parse(a.iso) : Number.POSITIVE_INFINITY }))
        .filter(a => a.ts >= now)
        .sort((x, y) => x.ts - y.ts)[0];

      if (!upcoming) {
        setInfo({ exists: false, withinCheckInWindow: false });
        return;
      }

      const msUntil = upcoming.ts - now;
      const within = msUntil <= checkInWindowMinutes * 60_000;
      setInfo({
        exists: true,
        appointmentId: upcoming.id,
        doctorUserId: upcoming.doctorUserId,
        doctorName: upcoming.doctorName,
        scheduledAt: upcoming.iso,
        readableTime: upcoming.iso ? new Date(upcoming.iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : undefined,
        withinCheckInWindow: within,
      });
    } finally {
      setLoading(false);
    }
  }, [checkInWindowMinutes]);

  useEffect(() => { refresh(); }, [refresh]);

  return { info, loading, refresh };
}



