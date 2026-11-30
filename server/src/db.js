import mongoose from 'mongoose';
import { config } from './config.js';

export async function connectDb() {
  mongoose.connection.on('error', (err) => console.error('MongoDB error:', err.message));
  mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'));

  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10_000 });
  console.log(`Connected to MongoDB (${mongoose.connection.name})`);
}
