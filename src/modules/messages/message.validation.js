import { z } from 'zod';

export const createMessageSchema = z.object({
    tenantId: z.string().trim().min(1).max(100),
    conversationId: z.string().trim().min(1).max(100),
    to: z.string().trim().min(1).max(30),
    text: z.string().trim().min(1).max(4096),
});

export const conversationParamsSchema = z.object({
    conversationId: z.string().trim().min(1).max(100),
});

export const paginationSchema = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(20),
    cursor: z.string().optional(),
});
export const messageIdSchema = z.object({
    messageId: z.string().regex(
        /^[a-f\d]{24}$/i,
        'Invalid message ID'
    ),
});
