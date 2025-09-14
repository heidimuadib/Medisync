import { pool } from '../../config/database';

// Get doctor availability for a given month (admin version)
export const getDoctorAvailability = async (doctorId: string, month: string) => {
  let actualDoctorId: string;
  
  // First, try to find if it's a doctor ID directly
  const doctorRes = await pool.query('SELECT id FROM doctors WHERE id = $1', [doctorId]);
  if (doctorRes.rowCount && doctorRes.rowCount > 0) {
    // It's a doctor ID
    actualDoctorId = doctorId;
  } else {
    // Not a doctor ID, check if it's an email or user ID
    let userId: string;
    if (doctorId.includes('@')) {
      // It's an email, get the user ID
      const userRes = await pool.query('SELECT id FROM users WHERE email = $1', [doctorId]);
      if (userRes.rowCount === 0) {
        throw new Error('User not found for this email');
      }
      userId = userRes.rows[0].id;
    } else {
      // Assume it's a user ID
      userId = doctorId;
    }
    
    // Get the doctor ID from the user ID
    const doctorByUserRes = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [userId]);
    if (doctorByUserRes.rowCount === 0) {
      throw new Error('Doctor not found for this user');
    }
    actualDoctorId = doctorByUserRes.rows[0].id;
  }

  // Parse month to get start and end dates
  const [year, monthNum] = month.split('-').map(Number);
  const startDate = new Date(year, monthNum - 1, 1);
  const endDate = new Date(year, monthNum, 0); // Last day of the month

  // Format dates as YYYY-MM-DD strings for database comparison
  const startDateStr = `${year}-${monthNum.toString().padStart(2, '0')}-01`;
  const endDateStr = `${year}-${monthNum.toString().padStart(2, '0')}-${endDate.getDate().toString().padStart(2, '0')}`;

  // Query doctor_exceptions for the month
  const result = await pool.query(
    `SELECT exception_date, is_available, reason, start_time, end_time
     FROM doctor_exceptions
     WHERE doctor_id = $1 
       AND exception_date >= $2 
       AND exception_date <= $3
     ORDER BY exception_date`,
    [actualDoctorId, startDateStr, endDateStr]
  );

  const mapped = result.rows.map((row: any) => ({
    date: row.exception_date,
    isAvailable: row.is_available,
    reason: row.reason,
    startTime: row.start_time,
    endTime: row.end_time,
  }));
  
  
  return mapped;
};

// Toggle doctor availability for a specific date (admin version)
export const toggleDoctorAvailability = async (doctorId: string, date: string) => {
  let actualDoctorId: string;
  
  // First, try to find if it's a doctor ID directly
  const doctorRes = await pool.query('SELECT id FROM doctors WHERE id = $1', [doctorId]);
  if (doctorRes.rowCount && doctorRes.rowCount > 0) {
    // It's a doctor ID
    actualDoctorId = doctorId;
  } else {
    // Not a doctor ID, check if it's an email or user ID
    let userId: string;
    if (doctorId.includes('@')) {
      // It's an email, get the user ID
      const userRes = await pool.query('SELECT id FROM users WHERE email = $1', [doctorId]);
      if (userRes.rowCount === 0) {
        throw new Error('User not found for this email');
      }
      userId = userRes.rows[0].id;
    } else {
      // Assume it's a user ID
      userId = doctorId;
    }
    
    // Get the doctor ID from the user ID
    const doctorByUserRes = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [userId]);
    if (doctorByUserRes.rowCount === 0) {
      throw new Error('Doctor not found for this user');
    }
    actualDoctorId = doctorByUserRes.rows[0].id;
  }

  // Check if exception exists for this date
  const existingRes = await pool.query(
    'SELECT id, is_available FROM doctor_exceptions WHERE doctor_id = $1 AND exception_date = $2',
    [actualDoctorId, date]
  );

  if (existingRes.rowCount && existingRes.rowCount > 0) {
    const existing = existingRes.rows[0];
    if (existing.is_available) {
      // If currently available override, delete the exception (return to default)
      await pool.query('DELETE FROM doctor_exceptions WHERE id = $1', [existing.id]);
      return { date, isAvailable: null, action: 'deleted' }; // null means default (available)
    } else {
      // If currently unavailable, make it available override
      await pool.query(
        'UPDATE doctor_exceptions SET is_available = true, updated_at = NOW() WHERE id = $1',
        [existing.id]
      );
      return { date, isAvailable: true, action: 'updated' };
    }
  } else {
    // No exception exists, create one marking the date as unavailable
    await pool.query(
      'INSERT INTO doctor_exceptions (doctor_id, exception_date, is_available, reason) VALUES ($1, $2, false, $3)',
      [actualDoctorId, date, 'Marked unavailable by admin']
    );
    return { date, isAvailable: false, action: 'created' };
  }
};

// Batch update doctor availability (admin version)
export const batchUpdateDoctorAvailability = async (doctorId: string, changes: { date: string, isAvailable: boolean | null, startTime?: string, endTime?: string, reason?: string }[]) => {
  let actualDoctorId: string;
  // First, try to find if it's a doctor ID directly
  const doctorRes = await pool.query('SELECT id FROM doctors WHERE id = $1', [doctorId]);
  if (doctorRes.rowCount && doctorRes.rowCount > 0) {
    actualDoctorId = doctorId;
  } else {
    // Not a doctor ID, check if it's an email or user ID
    let userId: string;
    if (doctorId.includes('@')) {
      const userRes = await pool.query('SELECT id FROM users WHERE email = $1', [doctorId]);
      if (userRes.rowCount === 0) {
        throw new Error('User not found for this email');
      }
      userId = userRes.rows[0].id;
    } else {
      userId = doctorId;
    }
    const doctorByUserRes = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [userId]);
    if (doctorByUserRes.rowCount === 0) {
      throw new Error('Doctor not found for this user');
    }
    actualDoctorId = doctorByUserRes.rows[0].id;
  }

  const results = [];
  for (const change of changes) {
    const { date, isAvailable, startTime, endTime, reason } = change;
    console.log('[BATCH] processing:', { date, isAvailable, startTime, endTime, reason });
    
    const existingRes = await pool.query(
      'SELECT id, is_available, start_time, end_time FROM doctor_exceptions WHERE doctor_id = $1 AND exception_date = $2',
      [actualDoctorId, date]
    );
    
    if (isAvailable === false) {
      if (existingRes.rowCount && existingRes.rowCount > 0) {
        const existing = existingRes.rows[0];
        if (existing.is_available === false) {
          // Already unavailable, skip
          results.push({ date, isAvailable: false, action: 'unchanged' });
        } else {
          // Update to unavailable
          await pool.query(
            'UPDATE doctor_exceptions SET is_available = false, start_time = NULL, end_time = NULL, updated_at = NOW(), reason = $2 WHERE id = $1',
            [existing.id, reason || 'Marked unavailable by admin']
          );
          results.push({ date, isAvailable: false, action: 'updated' });
        }
      } else {
        // Insert new unavailable exception
        await pool.query(
          'INSERT INTO doctor_exceptions (doctor_id, exception_date, is_available, reason) VALUES ($1, $2, false, $3)',
          [actualDoctorId, date, reason || 'Marked unavailable by admin']
        );
        results.push({ date, isAvailable: false, action: 'created' });
      }
    } else if (isAvailable === true) {
      // Handle time override (available with custom times)
      if (existingRes.rowCount && existingRes.rowCount > 0) {
        const existing = existingRes.rows[0];
        // Update existing exception with time override
        await pool.query(
          'UPDATE doctor_exceptions SET is_available = true, start_time = $2, end_time = $3, updated_at = NOW(), reason = $4 WHERE id = $1',
          [existing.id, startTime, endTime, reason || 'Custom time range set by admin']
        );
        results.push({ date, isAvailable: true, startTime, endTime, action: 'updated' });
      } else {
        // Insert new time override exception
        await pool.query(
          'INSERT INTO doctor_exceptions (doctor_id, exception_date, is_available, start_time, end_time, reason) VALUES ($1, $2, true, $3, $4, $5)',
          [actualDoctorId, date, startTime, endTime, reason || 'Custom time range set by admin']
        );
        results.push({ date, isAvailable: true, startTime, endTime, action: 'created' });
      }
    } else if (isAvailable === null) {
      if (existingRes.rowCount && existingRes.rowCount > 0) {
        // Remove exception (reset to default)
        await pool.query('DELETE FROM doctor_exceptions WHERE id = $1', [existingRes.rows[0].id]);
        results.push({ date, isAvailable: null, action: 'deleted' });
      } else {
        // Already default
        results.push({ date, isAvailable: null, action: 'unchanged' });
      }
    }
  }
  return results;
};
