import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';
import { User } from '../models/User.js';
import { Resource } from '../models/Resource.js';
import { BorrowRequest } from '../models/BorrowRequest.js';
import { RequestEvent } from '../models/RequestEvent.js';
import { Rating } from '../models/Rating.js';

export async function connectDB(dbName = 'sharesphere') {
  if (!env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not set in .env. Please add your MongoDB Atlas connection string.');
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  // Fallback to public DNS if Node's c-ares resolver defaults to loopback (causes querySrv ECONNREFUSED on Windows)
  const servers = dns.getServers();
  if (servers.length === 0 || servers.every((s) => s === '127.0.0.1' || s === '::1')) {
    dns.setServers(['1.1.1.1', '8.8.8.8']);
  }

  await mongoose.connect(env.MONGODB_URI, {
    dbName,
    serverSelectionTimeoutMS: 10000,
  });

  await Promise.all([
    User.createIndexes(),
    Resource.createIndexes(),
    BorrowRequest.createIndexes(),
    RequestEvent.createIndexes(),
    Rating.createIndexes(),
  ]);

  return mongoose.connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
