import bcrypt from 'bcryptjs';

export const hashPassword = async (password: string): Promise<string> => {
  const saltRounds = 10;
  return await bcrypt.hash(password, saltRounds);
};

export const verifyPassword = async (password: string, hash: string): Promise<boolean> => {
  return await bcrypt.compare(password, hash);
};

// Generate sample password hashes for testing
export const generateSampleHashes = async () => {
  const password = 'password123';
  const hash = await hashPassword(password);
  console.log('Sample password hash for "password123":', hash);
  return hash;
};
