import Message from './message.model.js';
import ApiError from '../../utils/ApiError.js';
import { MESSAGE_STATUS } from '../../constants/message-status.js';

const messageService = {
    createMessage: async (data, tenantId) => {
        if (data.tenantId !== tenantId) {
            throw ApiError(403, 'Tenant ID mismatch');
        }

        const message = await Message.create({
            ...data,
            tenantId,
            status: MESSAGE_STATUS.QUEUED,
        });

        return message;
    },

    getConversationMessages: async ({
        tenantId,
        conversationId,
        limit,
        cursor,
    }) => {
        const query = {
            tenantId,
            conversationId,
        };

        if (cursor) {
            if (!/^[a-f\d]{24}$/i.test(cursor)) {
                throw ApiError(400, 'Invalid pagination cursor');
            }

            const cursorMessage = await Message.findOne({
                _id: cursor,
                tenantId,
                conversationId,
            }).select('_id createdAt');

            if (!cursorMessage) {
                throw ApiError(400, 'Invalid pagination cursor');
            }

            query.$or = [
                { createdAt: { $gt: cursorMessage.createdAt } },
                {
                    createdAt: cursorMessage.createdAt,
                    _id: { $gt: cursorMessage._id },
                },
            ];
        }

        const messages = await Message.find(query)
            .sort({ createdAt: 1, _id: 1 })
            .limit(limit + 1)
            .lean();

        const hasMore = messages.length > limit;

        if (hasMore) {
            messages.pop();
        }

        return {
            messages,
            pagination: {
                limit,
                hasMore,
                nextCursor: hasMore
                    ? messages[messages.length - 1]._id
                    : null,
            },
        };
    },
    getMessageById: async (messageId, tenantId) => {
        const message = await Message.findOne({
            _id: messageId,
            tenantId,
        }).lean();

        if (!message) {
            throw ApiError(404, 'Message not found');
        }

        return message;
    },
};

export default messageService;