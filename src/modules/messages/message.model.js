import mongoose from 'mongoose';
import { MESSAGE_STATUS, MESSAGE_STATUS_VALUES } from '../../constants/message-status.js';

const messageSchema = new mongoose.Schema(
    {
        tenantId: {
            type: String,
            required: true,
            trim: true,
        },

        conversationId: {
            type: String,
            required: true,
            trim: true,
        },

        to: {
            type: String,
            required: true,
            trim: true,
        },

        text: {
            type: String,
            required: true,
            trim: true,
            maxlength: 4096,
        },

        status: {
            type: String,
            enum: MESSAGE_STATUS_VALUES,
            default: MESSAGE_STATUS.QUEUED,
        },

        sentAt: {
            type: Date,
            default: null,
        },

        deliveredAt: {
            type: Date,
            default: null,
        },

        readAt: {
            type: Date,
            default: null,
        },

        failedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

// Efficient tenant-wise conversation history
messageSchema.index({
    tenantId: 1,
    conversationId: 1,
    createdAt: 1,
    _id: 1,
});

const Message =
    mongoose.models.Message ||
    mongoose.model('Message', messageSchema);

export default Message;