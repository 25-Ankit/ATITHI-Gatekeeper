import mongoose from 'mongoose';
import env from './env.js';

// Disable Mongoose command buffering so operations fail immediately if disconnected
// instead of hanging for 10,000ms with buffering timeout errors.
mongoose.set('bufferCommands', false);

let isConnected = false;

mongoose.connection.on('connected', () => {
  isConnected = true;
  console.log('[database] MongoDB connected');
});

mongoose.connection.on('error', (err) => {
  isConnected = false;
  console.error('[database] MongoDB connection error:', err.message);
});

mongoose.connection.on('disconnected', () => {
  isConnected = false;
  console.warn('[database] MongoDB disconnected');
});

export async function connectDatabase() {
  if (!env.mongoUri) {
    console.warn('[database] MONGODB_URI is not set — database features unavailable. Readiness will report not_ready.');
    return false;
  }

  if (isDatabaseConnected()) return true;

  const uri = env.mongoUri.trim();
  if (!uri.startsWith('mongodb://') && !uri.startsWith('mongodb+srv://')) {
    console.error('[database] Invalid MONGODB_URI: connection string must begin with "mongodb://" or "mongodb+srv://"');
    return false;
  }

  try {
    await mongoose.connect(uri, {
      dbName: env.mongoDbName,
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 10000,
    });
    isConnected = true;
    return true;
  } catch (err) {
    isConnected = false;
    console.error('[database] Failed to connect to MongoDB:', err.message);

    if (err.name === 'MongoServerSelectionError' || err.name === 'MongooseServerSelectionError') {
      console.error('[database] Diagnostic: Server selection timeout. Please verify that:');
      console.error('  1. The MongoDB Atlas host/cluster address in MONGODB_URI is correct.');
      console.error('  2. Network Access in MongoDB Atlas allows connections from this IP address.');
      console.error('  3. Outbound network traffic on port 27017 is not blocked by a firewall or proxy.');
    } else if (err.code === 8000 || /auth/i.test(err.message)) {
      console.error('[database] Diagnostic: Authentication failed. Please verify the database username and password in MONGODB_URI.');
    } else if (/dns|enotfound|querysrv/i.test(err.message)) {
      console.error('[database] Diagnostic: DNS lookup failed. Please verify the cluster domain and local DNS configuration.');
    }

    return false;
  }
}

export async function disconnectDatabase() {
  isConnected = false;
  await mongoose.disconnect();
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}
