
import request from 'supertest';
import app from '../../src/app.js';

import WebhookEvent from '../../src/modules/webhooks/webhook-event.model.js';

describe('Provider Webhook API', () => {
    const tenantId = 'tenant_001';

    // Har test ke liye ek fresh message create karega
    const createMessage = async () => {
        const response = await request(app)
            .post('/api/v1/messages')
            .set('x-tenant-id', tenantId)
            .send({
                tenantId,
                conversationId: 'conversation_001',
                to: '+919876543210',
                text: 'Webhook automated test',
            });

        return response.body.data._id;
    };

    // Webhook request bhejne ke liye helper
    const sendWebhook = async (data) => {
        return request(app)
            .post('/api/v1/webhooks/provider')
            .send(data);
    };

    test('should update message status to SENT', async () => {
        const messageId = await createMessage();

        const response = await sendWebhook({
            eventId: 'evt_test_sent_001',
            messageId,
            status: 'SENT',
            occurredAt: '2026-11-27T10:00:00.000Z',
        });

        expect(response.statusCode).toBe(200);
        expect(response.body.data.messageUpdated).toBe(true);
        expect(response.body.data.status).toBe('SENT');
    });

    test('should ignore duplicate webhook events', async () => {
        const messageId = await createMessage();

        const webhookData = {
            eventId: 'evt_test_duplicate_001',
            messageId,
            status: 'SENT',
            occurredAt: '2026-11-27T10:00:00.000Z',
        };

        await sendWebhook(webhookData);

        const response = await sendWebhook(webhookData);

        expect(response.statusCode).toBe(200);
        expect(response.body.data.duplicate).toBe(true);
        expect(response.body.data.messageUpdated).toBe(false);
    });

    test('should ignore out-of-order webhook events', async () => {
        const messageId = await createMessage();

        // Pehle DELIVERED event bhejenge
        await sendWebhook({
            eventId: 'evt_test_delivered_001',
            messageId,
            status: 'DELIVERED',
            occurredAt: '2026-11-27T10:05:00.000Z',
        });

        // Uske baad purana SENT event bhejenge
        const response = await sendWebhook({
            eventId: 'evt_test_old_sent_001',
            messageId,
            status: 'SENT',
            occurredAt: '2026-11-27T10:02:00.000Z',
        });

        expect(response.statusCode).toBe(200);
        expect(response.body.data.ignored).toBe(true);
        expect(response.body.data.messageUpdated).toBe(false);

        // Confirm karenge ki status DELIVERED hi hai
        const messageResponse = await request(app)
            .get(`/api/v1/messages/${messageId}`)
            .set('x-tenant-id', tenantId);

        expect(messageResponse.body.data.status).toBe('DELIVERED');
    });

    test('should safely ignore webhook for unknown message', async () => {
        const response = await sendWebhook({
            eventId: 'evt_test_unknown_001',
            messageId: '6b096f7b87a4b43ecc9d4b99',
            status: 'SENT',
            occurredAt: '2026-11-27T10:00:00.000Z',
        });

        expect(response.statusCode).toBe(200);
        expect(response.body.data.ignored).toBe(true);
        expect(response.body.data.messageUpdated).toBe(false);
    });

    test('should reject invalid webhook payload', async () => {
        const response = await sendWebhook({
            eventId: '',
            messageId: 'invalid-id',
            status: 'INVALID_STATUS',
            occurredAt: 'invalid-date',
        });

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
    });

    test('should update message status to FAILED', async () => {
        const messageId = await createMessage();

        const response = await sendWebhook({
            eventId: 'evt_test_failed_001',
            messageId,
            status: 'FAILED',
            occurredAt: '2026-11-27T10:00:00.000Z',
        });

        expect(response.statusCode).toBe(200);
        expect(response.body.data.messageUpdated).toBe(true);
        expect(response.body.data.status).toBe('FAILED');

        const messageResponse = await request(app)
            .get(`/api/v1/messages/${messageId}`)
            .set('x-tenant-id', tenantId);

        expect(messageResponse.body.data.status).toBe('FAILED');
    });

    test('should ignore SENT event after message has FAILED', async () => {
        const messageId = await createMessage();

        await sendWebhook({
            eventId: 'evt_test_failed_002',
            messageId,
            status: 'FAILED',
            occurredAt: '2026-11-27T10:00:00.000Z',
        });

        const response = await sendWebhook({
            eventId: 'evt_test_sent_after_failed_001',
            messageId,
            status: 'SENT',
            occurredAt: '2026-11-27T10:05:00.000Z',
        });

        expect(response.statusCode).toBe(200);
        expect(response.body.data.ignored).toBe(true);
        expect(response.body.data.messageUpdated).toBe(false);
    });

    test('should ignore FAILED event after message has been READ', async () => {
        const messageId = await createMessage();

        await sendWebhook({
            eventId: 'evt_test_read_001',
            messageId,
            status: 'READ',
            occurredAt: '2026-11-27T10:05:00.000Z',
        });

        const response = await sendWebhook({
            eventId: 'evt_test_failed_after_read_001',
            messageId,
            status: 'FAILED',
            occurredAt: '2026-11-27T10:06:00.000Z',
        });

        expect(response.statusCode).toBe(200);
        expect(response.body.data.ignored).toBe(true);
        expect(response.body.data.messageUpdated).toBe(false);

        const messageResponse = await request(app)
            .get(`/api/v1/messages/${messageId}`)
            .set('x-tenant-id', tenantId);

        expect(messageResponse.body.data.status).toBe('READ');
    });

    test('should ignore READ event with an older timestamp', async () => {
        const messageId = await createMessage();

        await sendWebhook({
            eventId: 'evt_test_delivered_timestamp_001',
            messageId,
            status: 'DELIVERED',
            occurredAt: '2026-11-27T10:05:00.000Z',
        });

        const response = await sendWebhook({
            eventId: 'evt_test_old_read_001',
            messageId,
            status: 'READ',
            occurredAt: '2026-11-27T10:03:00.000Z',
        });

        expect(response.statusCode).toBe(200);
        expect(response.body.data.ignored).toBe(true);
        expect(response.body.data.messageUpdated).toBe(false);

        const messageResponse = await request(app)
            .get(`/api/v1/messages/${messageId}`)
            .set('x-tenant-id', tenantId);

        expect(messageResponse.body.data.status).toBe('DELIVERED');
    });


    test('should handle concurrent duplicate webhook requests safely', async () => {
        const messageId = await createMessage();

        const webhookData = {
            eventId: 'evt_test_concurrent_001',
            messageId,
            status: 'SENT',
            occurredAt: '2026-11-27T10:00:00.000Z',
        };

        // Same event ki 2 requests simultaneously bhejenge
        const responses = await Promise.all([
            sendWebhook(webhookData),
            sendWebhook(webhookData),
        ]);

        // Dono requests successfully acknowledge honi chahiye
        expect(responses[0].statusCode).toBe(200);
        expect(responses[1].statusCode).toBe(200);

        // Ek request update karegi, doosri duplicate hogi
        const updatedResponses = responses.filter(
            (response) => response.body.data.messageUpdated === true
        );

        const duplicateResponses = responses.filter(
            (response) => response.body.data.duplicate === true
        );

        expect(updatedResponses.length).toBe(1);
        expect(duplicateResponses.length).toBe(1);

        // Database mein event sirf ek baar save hona chahiye
        const eventCount = await WebhookEvent.countDocuments({
            eventId: webhookData.eventId,
        });

        expect(eventCount).toBe(1);

        // Message ka final status SENT hona chahiye
        const messageResponse = await request(app)
            .get(`/api/v1/messages/${messageId}`)
            .set('x-tenant-id', tenantId);

        expect(messageResponse.body.data.status).toBe('SENT');
    });


});
