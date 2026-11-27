
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

let mongoServer;

beforeAll(async () => {
    mongoServer = await MongoMemoryReplSet.create({
        replSet: {
            count: 1,
        },
    });

    const mongoUri = mongoServer.getUri();

    await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 10000,
    });

    await mongoose.connection.db.admin().ping();

    console.log(
        'Test MongoDB connected. Ready state:',
        mongoose.connection.readyState
    );
});

afterEach(async () => {
    const collections = mongoose.connection.collections;

    for (const collection of Object.values(collections)) {
        await collection.deleteMany({});
    }
});

afterAll(async () => {
    await mongoose.disconnect();

    if (mongoServer) {
        await mongoServer.stop();
    }
});
