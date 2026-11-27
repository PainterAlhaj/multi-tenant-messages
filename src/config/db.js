import mongoose from 'mongoose';
import { env } from './env.js';

const connectDB = async () => {
    try {
        mongoose.connection.on('disconnected', () => {
            console.warn('MongoDB disconnected');
        });

        mongoose.connection.on('reconnected', () => {
            console.log('MongoDB reconnected');
        });

        mongoose.connection.on('error', (error) => {
            console.error('MongoDB connection error:', error.message);
        });

        await mongoose.connect(env.MONGODB_URI);

        console.log('MongoDB connected successfully');
    } catch (error) {
        console.error('MongoDB connection failed:', error.message);
        process.exit(1);
    }
};

export default connectDB;