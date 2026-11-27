import messageService from './message.service.js';
import ApiResponse from '../../utils/ApiResponse.js';

const messageController = {
    createMessage: async (req, res) => {
        const message = await messageService.createMessage(
            req.body,
            req.tenantId
        );

        res.status(201).json(
            ApiResponse(201, 'Message created successfully', message)
        );
    },

    getConversationMessages: async (req, res) => {
        const result = await messageService.getConversationMessages({
            tenantId: req.tenantId,
            conversationId: req.params.conversationId,
            ...res.locals.validatedQuery,
        });

        res.status(200).json(
            ApiResponse(200, 'Messages fetched successfully', result)
        );
    },
    getMessageById: async (req, res) => {
        const message = await messageService.getMessageById(
            req.params.messageId,
            req.tenantId
        );

        res.status(200).json(
            ApiResponse(200, 'Message fetched successfully', message)
        );
    },
};

export default messageController;