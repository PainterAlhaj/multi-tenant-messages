import { Router } from 'express';

import messageController from './message.controller.js';

import {
    createMessageSchema,
    conversationParamsSchema,
    paginationSchema,
    messageIdSchema
} from './message.validation.js';

import validate from '../../middlewares/validate.middleware.js';
import tenantMiddleware from '../../middlewares/tenant.middleware.js';
import asyncHandler from '../../utils/asyncHandler.js';

const router = Router();

router.use(tenantMiddleware);

router.post(
    '/',
    validate(createMessageSchema),
    asyncHandler(messageController.createMessage)
);

router.get(
    '/conversations/:conversationId/messages',
    validate(conversationParamsSchema, 'params'),
    validate(paginationSchema, 'query'),
    asyncHandler(messageController.getConversationMessages)
);
router.get(
    '/:messageId',
    validate(messageIdSchema, 'params'),
    asyncHandler(messageController.getMessageById)
);
export default router;