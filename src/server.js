import app from './app.js';
import connectDB from './config/db.js';
import { env } from './config/env.js';
import shutdown from './utils/shutdown.js';

let server;

const startServer = async () => {
    try {
        await connectDB();

        server = app.listen(env.PORT, () => {
            console.log(`Server running on port ${env.PORT}`);
            console.log(`Environment: ${env.NODE_ENV}`);
        });
    } catch (error) {
        console.error('Server startup failed:', error.message);
        process.exit(1);
    }
};

process.on('SIGINT', () => shutdown(server, 'SIGINT'));
process.on('SIGTERM', () => shutdown(server, 'SIGTERM'));

startServer();