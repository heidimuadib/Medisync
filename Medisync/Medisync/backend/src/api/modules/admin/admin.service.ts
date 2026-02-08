import { pool } from '../../../config/database.js';

export const getDoctorAvailability = async (doctorId: string, month: string) => {
  let actualDoctorId: string;
  const doctorRes = await pool.query('SELECT id FROM doctors WHERE id = $1', [doctorId]);
  if (doctorRes.rowCount && doctorRes.rowCount > 0) {
    actualDoctorId = doctorId;
  } else {
    let userId: string;
    if (doctorId.includes('@')) {
      const userRes = await pool.query('SELECT id FROM users WHERE email = $1', [doctorId]);
      if (userRes.rowCount === 0) { throw new Error('User not found for this email'); }
      userId = userRes.rows[0].id;
    } else {
      userId = doctorId;
    }
    const doctorByUserRes = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [userId]);
    if (doctorByUserRes.rowCount === 0) { throw new Error('Doctor not found for this user'); }
    actualDoctorId = doctorByUserRes.rows[0].id;
  }
  const [year, monthNum] = month.split('-').map(Number);
  const endDate = new Date(year, monthNum, 0);
  const startDateStr = `${year}-${monthNum.toString().padStart(2, '0')}-01`;
  const endDateStr = `${year}-${monthNum.toString().padStart(2, '0')}-${endDate.getDate().toString().padStart(2, '0')}`;
  const result = await pool.query(
    `SELECT exception_date, is_available, reason, start_time, end_time
     FROM doctor_exceptions
     WHERE doctor_id = $1 
       AND exception_date >= $2 
       AND exception_date <= $3
     ORDER BY exception_date`,
    [actualDoctorId, startDateStr, endDateStr]
  );
  return result.rows.map((row: any) => ({ date: row.exception_date, isAvailable: row.is_available, reason: row.reason, startTime: row.start_time, endTime: row.end_time }));
};

export const toggleDoctorAvailability = async (doctorId: string, date: string) => {
  let actualDoctorId: string;
  const doctorRes = await pool.query('SELECT id FROM doctors WHERE id = $1', [doctorId]);
  if (doctorRes.rowCount && doctorRes.rowCount > 0) {
    actualDoctorId = doctorId;
  } else {
    let userId: string;
    if (doctorId.includes('@')) {
      const userRes = await pool.query('SELECT id FROM users WHERE email = $1', [doctorId]);
      if (userRes.rowCount === 0) { throw new Error('User not found for this email'); }
      userId = userRes.rows[0].id;
    } else {
      userId = doctorId;
    }
    const doctorByUserRes = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [userId]);
    if (doctorByUserRes.rowCount === 0) { throw new Error('Doctor not found for this user'); }
    actualDoctorId = doctorByUserRes.rows[0].id;
  }
  const existingRes = await pool.query('SELECT id, is_available FROM doctor_exceptions WHERE doctor_id = $1 AND exception_date = $2', [actualDoctorId, date]);
  if (existingRes.rowCount && existingRes.rowCount > 0) {
    const existing = existingRes.rows[0];
    if (existing.is_available) {
      await pool.query('DELETE FROM doctor_exceptions WHERE id = $1', [existing.id]);
      return { date, isAvailable: null, action: 'deleted' };
    } else {
      await pool.query('UPDATE doctor_exceptions SET is_available = true, updated_at = NOW() WHERE id = $1', [existing.id]);
      return { date, isAvailable: true, action: 'updated' };
    }
  } else {
    await pool.query('INSERT INTO doctor_exceptions (doctor_id, exception_date, is_available, reason) VALUES ($1, $2, false, $3)', [actualDoctorId, date, 'Marked unavailable by admin']);
    return { date, isAvailable: false, action: 'created' };
  }
};

export const batchUpdateDoctorAvailability = async (
  doctorId: string,
  changes: { date: string, isAvailable: boolean | null, startTime?: string, endTime?: string, reason?: string }[]
) => {
  let actualDoctorId: string;
  const doctorRes = await pool.query('SELECT id FROM doctors WHERE id = $1', [doctorId]);
  if (doctorRes.rowCount && doctorRes.rowCount > 0) {
    actualDoctorId = doctorId;
  } else {
    let userId: string;
    if (doctorId.includes('@')) {
      const userRes = await pool.query('SELECT id FROM users WHERE email = $1', [doctorId]);
      if (userRes.rowCount === 0) { throw new Error('User not found for this email'); }
      userId = userRes.rows[0].id;
    } else {
      userId = doctorId;
    }
    const doctorByUserRes = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [userId]);
    if (doctorByUserRes.rowCount === 0) { throw new Error('Doctor not found for this user'); }
    actualDoctorId = doctorByUserRes.rows[0].id;
  }
  const results: any[] = [];
  for (const change of changes) {
    const { date, isAvailable, startTime, endTime, reason } = change;
    const existingRes = await pool.query('SELECT id, is_available, start_time, end_time FROM doctor_exceptions WHERE doctor_id = $1 AND exception_date = $2', [actualDoctorId, date]);
    if (isAvailable === false) {
      if (existingRes.rowCount && existingRes.rowCount > 0) {
        const existing = existingRes.rows[0];
        if (existing.is_available === false) {
          results.push({ date, isAvailable: false, action: 'unchanged' });
        } else {
          await pool.query('UPDATE doctor_exceptions SET is_available = false, start_time = NULL, end_time = NULL, updated_at = NOW(), reason = $2 WHERE id = $1', [existing.id, reason || 'Marked unavailable by admin']);
          results.push({ date, isAvailable: false, action: 'updated' });
        }
      } else {
        await pool.query('INSERT INTO doctor_exceptions (doctor_id, exception_date, is_available, reason) VALUES ($1, $2, false, $3)', [actualDoctorId, date, reason || 'Marked unavailable by admin']);
        results.push({ date, isAvailable: false, action: 'created' });
      }
    } else if (isAvailable === true) {
      if (existingRes.rowCount && existingRes.rowCount > 0) {
        const existing = existingRes.rows[0];
        await pool.query('UPDATE doctor_exceptions SET is_available = true, start_time = $2, end_time = $3, updated_at = NOW(), reason = $4 WHERE id = $1', [existing.id, startTime, endTime, reason || 'Custom time range set by admin']);
        results.push({ date, isAvailable: true, startTime, endTime, action: 'updated' });
      } else {
        await pool.query('INSERT INTO doctor_exceptions (doctor_id, exception_date, is_available, start_time, end_time, reason) VALUES ($1, $2, true, $3, $4, $5)', [actualDoctorId, date, startTime, endTime, reason || 'Custom time range set by admin']);
        results.push({ date, isAvailable: true, startTime, endTime, action: 'created' });
      }
    } else if (isAvailable === null) {
      if (existingRes.rowCount && existingRes.rowCount > 0) {
        await pool.query('DELETE FROM doctor_exceptions WHERE id = $1', [existingRes.rows[0].id]);
        results.push({ date, isAvailable: null, action: 'deleted' });
      } else {
        results.push({ date, isAvailable: null, action: 'unchanged' });
      }
    }
  }
  return results;
};


