import express from 'express';
import morgan from 'morgan';

import messageRoutes from './modules/messages/message.routes.js';
import webhookRoutes from './modules/webhooks/webhook.routes.js';
import errorMiddleware from './middlewares/error.middleware.js';

const app = express();

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

app.get('/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Server is healthy',
    });
});

app.use('/api/v1/messages', messageRoutes);
app.use('/api/v1/webhooks', webhookRoutes);

app.use(errorMiddleware);

export default app;