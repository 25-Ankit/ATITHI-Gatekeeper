/**
 * bootstrapAdmin.test.js
 * Unit tests for server/bootstrapAdmin.js
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { bootstrapAdmin } from '../bootstrapAdmin.js';
import User from '../models/User.js';
import { verifyPassword } from '../utils/password.js';

describe('Admin Bootstrap CLI Utility', () => {
  const validAdminData = {
    fullName: 'Chief Administrator',
    username: 'superadmin',
    password: 'SuperAdminPass123!',
    email: 'admin@society.org',
    phone: '+91 98765 43210',
  };

  it('creates the first admin account successfully', async () => {
    const admin = await bootstrapAdmin(validAdminData);

    expect(admin).toBeDefined();
    expect(admin.username).toBe('superadmin');
    expect(admin.role).toBe('ADMIN');
    expect(admin.isActive).toBe(true);
    expect(admin.email).toBe('admin@society.org');

    // Verify password was hashed with bcrypt
    const userInDb = await User.findById(admin._id).select('+passwordHash');
    expect(userInDb.passwordHash).toBeDefined();
    expect(userInDb.passwordHash).not.toBe(validAdminData.password);
    expect(await verifyPassword(validAdminData.password, userInDb.passwordHash)).toBe(true);
  });

  it('refuses to create a duplicate admin if one already exists', async () => {
    await bootstrapAdmin(validAdminData);

    await expect(
      bootstrapAdmin({
        fullName: 'Second Admin',
        username: 'admin2',
        password: 'AnotherAdminPass123!',
      }),
    ).rejects.toThrow('An admin account already exists. Refusing to create a duplicate.');
  });

  it('refuses if the username is already taken by a non-admin', async () => {
    // Create a resident with username 'superadmin'
    await User.create({
      fullName: 'Existing Resident',
      username: 'superadmin',
      passwordHash: 'dummyhash123',
      role: 'RESIDENT',
      isActive: true,
    });

    await expect(bootstrapAdmin(validAdminData)).rejects.toThrow(
      'Username "superadmin" is already taken.',
    );
  });

  it('rejects passwords shorter than 8 characters', async () => {
    await expect(
      bootstrapAdmin({
        fullName: 'Chief Admin',
        username: 'adminshort',
        password: 'short',
      }),
    ).rejects.toThrow('BOOTSTRAP_ADMIN_PASSWORD must be at least 8 characters');
  });

  it('rejects missing required parameters', async () => {
    await expect(
      bootstrapAdmin({
        fullName: '',
        username: 'admin',
        password: 'password123',
      }),
    ).rejects.toThrow('Missing required parameters');
  });
});
