import 'dotenv/config';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import env from './config/env.js';
import User from './models/User.js';
import { hashPassword } from './utils/password.js';

/**
 * Creates the initial society admin user.
 * Can be called programmatically (in tests or seeders) or via CLI:
 *   BOOTSTRAP_ADMIN_NAME="..." BOOTSTRAP_ADMIN_USERNAME="..." BOOTSTRAP_ADMIN_PASSWORD="..." npm run bootstrap:admin
 */
export async function bootstrapAdmin(options = {}) {
  const fullName = options.fullName ?? process.env.BOOTSTRAP_ADMIN_NAME;
  const username = options.username ?? process.env.BOOTSTRAP_ADMIN_USERNAME;
  const password = options.password ?? process.env.BOOTSTRAP_ADMIN_PASSWORD;
  const email = options.email ?? process.env.BOOTSTRAP_ADMIN_EMAIL;
  const phone = options.phone ?? process.env.BOOTSTRAP_ADMIN_PHONE ?? '';

  if (!fullName || !username || !password) {
    throw new Error(
      'Missing required parameters: BOOTSTRAP_ADMIN_NAME, BOOTSTRAP_ADMIN_USERNAME, BOOTSTRAP_ADMIN_PASSWORD are required',
    );
  }

  if (password.length < 8) {
    throw new Error('BOOTSTRAP_ADMIN_PASSWORD must be at least 8 characters');
  }

  const existingAdmin = await User.findOne({ role: 'ADMIN' });
  if (existingAdmin) {
    throw new Error('An admin account already exists. Refusing to create a duplicate.');
  }

  const existingUsername = await User.findOne({ username: username.toLowerCase() });
  if (existingUsername) {
    throw new Error(`Username "${username}" is already taken.`);
  }

  const passwordHash = await hashPassword(password);

  const admin = await User.create({
    fullName,
    username: username.toLowerCase(),
    email: email || undefined,
    phone,
    passwordHash,
    role: 'ADMIN',
    isActive: true,
  });

  return admin;
}

// CLI entry point
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  (async () => {
    if (!env.mongoUri) {
      console.error('MONGODB_URI is not set. Cannot bootstrap admin without database connection.');
      process.exit(1);
    }

    try {
      await mongoose.connect(env.mongoUri, {
        dbName: env.mongoDbName,
        serverSelectionTimeoutMS: 10000,
      });

      const admin = await bootstrapAdmin();
      console.log(`Admin account "${admin.username}" created successfully.`);
      console.log('You can now log in with the credentials you provided.');

      await mongoose.disconnect();
      process.exit(0);
    } catch (err) {
      console.error('Bootstrap failed:', err.message);
      await mongoose.disconnect().catch(() => {});
      process.exit(1);
    }
  })();
}
