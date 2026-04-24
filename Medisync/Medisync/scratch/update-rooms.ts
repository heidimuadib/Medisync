import { pool } from '../backend/src/config/database.ts';

async function updateRooms() {
  console.log('Updating mock rooms...');
  try {
    await pool.query("UPDATE doctors SET room_number = 'Room ' || (floor(random() * 5) + 1)::text WHERE room_number IS NULL");
    console.log('Mock rooms updated');
  } catch (error) {
    console.error('Error:', error);
  } finally {
    process.exit();
  }
}

updateRooms();
