
import { Router } from 'express';

import webhookController from './webhook.controller.js';
import { providerWebhookSchema } from './webhook.validation.js';

import validate from '../../middlewares/validate.middleware.js';
import asyncHandler from '../../utils/asyncHandler.js';

const router = Router();

router.post(
    '/provider',
    validate(providerWebhookSchema),
    asyncHandler(webhookController.handleProviderWebhook)
);

export default router;
