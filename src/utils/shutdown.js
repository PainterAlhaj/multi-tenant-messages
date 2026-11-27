import mongoose from 'mongoose';

const shutdown = async (server, signal) => {
    console.log(`${signal} received. Shutting down...`);

    try {
        if (server) {
            await new Promise((resolve, reject) => {
                server.close((error) => {
                    if (error) reject(error);
                    else resolve();
                });
            });
        }

        await mongoose.connection.close();

        console.log('Server and database connections closed');
        process.exit(0);
    } catch (error) {
        console.error('Shutdown failed:', error.message);
        process.exit(1);
    }
};

export default shutdown;