const bcrypt = require('bcryptjs');

async function generateHashes() {
  const password = 'password123';
  const saltRounds = 10;
  
  try {
    const hash = await bcrypt.hash(password, saltRounds);
    console.log('Password:', password);
    console.log('Hash:', hash);
    console.log('\nCopy this hash to replace the placeholder in medisync.sql');
    
    // Verify the hash works
    const isValid = await bcrypt.compare(password, hash);
    console.log('Hash verification:', isValid ? 'SUCCESS' : 'FAILED');
    
  } catch (error) {
    console.error('Error generating hash:', error);
  }
}

generateHashes();
