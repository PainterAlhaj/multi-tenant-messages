import mongoose from 'mongoose';
import { MESSAGE_STATUS_VALUES } from '../../constants/message-status.js';

const webhookEventSchema = new mongoose.Schema(
    {
        eventId: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },

        messageId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Message',
            required: true,
        },

        status: {
            type: String,
            required: true,
            enum: MESSAGE_STATUS_VALUES.filter(
                (status) => status !== 'QUEUED'
            ),
        },

        occurredAt: {
            type: Date,
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

// Efficient event history for a message
webhookEventSchema.index({
    messageId: 1,
    occurredAt: 1,
});

const WebhookEvent =
    mongoose.models.WebhookEvent ||
    mongoose.model('WebhookEvent', webhookEventSchema);

export default WebhookEvent;