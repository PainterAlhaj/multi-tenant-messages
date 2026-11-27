import { z } from 'zod';

export const providerWebhookSchema = z.object({
    eventId: z.string().trim().min(1).max(150),

    messageId: z.string().regex(
        /^[a-f\d]{24}$/i,
        'Invalid message ID'
    ),

    status: z.enum([
        'SENT',
        'DELIVERED',
        'READ',
        'FAILED',
    ]),

    occurredAt: z.string().datetime(),
});