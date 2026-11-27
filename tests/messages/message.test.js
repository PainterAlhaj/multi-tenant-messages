import request from 'supertest';
import app from '../../src/app.js';


describe('Message API', () => {
    const tenantId = 'tenant_001';

    let messageId;

    test('GET /health should return 200', async () => {
        const response = await request(app).get('/health');

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
    });

    test('should create a new message', async () => {
        const response = await request(app)
            .post('/api/v1/messages')
            .set('x-tenant-id', tenantId)
            .send({
                tenantId,
                conversationId: 'conversation_001',
                to: '+919876543210',
                text: 'Hello from automated test',
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.data.status).toBe('QUEUED');

        messageId = response.body.data._id;
    });

    test('should reject invalid message data', async () => {
        const response = await request(app)
            .post('/api/v1/messages')
            .set('x-tenant-id', tenantId)
            .send({
                tenantId,
                conversationId: 'conversation_001',
                to: '+919876543210',
                text: '',
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
    });

    test('should reject request without tenant header', async () => {
        const response = await request(app)
            .post('/api/v1/messages')
            .send({
                tenantId,
                conversationId: 'conversation_001',
                to: '+919876543210',
                text: 'Hello',
            });

        expect(response.statusCode).toBe(401);
    });

    test('should fetch message by ID', async () => {
        const createResponse = await request(app)
            .post('/api/v1/messages')
            .set('x-tenant-id', tenantId)
            .send({
                tenantId,
                conversationId: 'conversation_001',
                to: '+919876543210',
                text: 'Fetch test message',
            });

        const id = createResponse.body.data._id;

        const response = await request(app)
            .get(`/api/v1/messages/${id}`)
            .set('x-tenant-id', tenantId);

        expect(response.statusCode).toBe(200);
        expect(response.body.data._id).toBe(id);
    });

    test('should not allow another tenant to access the message', async () => {
        const createResponse = await request(app)
            .post('/api/v1/messages')
            .set('x-tenant-id', tenantId)
            .send({
                tenantId,
                conversationId: 'conversation_001',
                to: '+919876543210',
                text: 'Tenant isolation test',
            });

        const id = createResponse.body.data._id;

        const response = await request(app)
            .get(`/api/v1/messages/${id}`)
            .set('x-tenant-id', 'tenant_002');

        expect(response.statusCode).toBe(404);
        expect(response.body.message).toBe('Message not found');
    });


    test('should fetch conversation messages', async () => {
        await request(app)
            .post('/api/v1/messages')
            .set('x-tenant-id', tenantId)
            .send({
                tenantId,
                conversationId: 'pagination_conversation',
                to: '+919876543210',
                text: 'First message',
            });

        const response = await request(app)
            .get('/api/v1/messages/conversations/pagination_conversation/messages')
            .set('x-tenant-id', tenantId);

        expect(response.statusCode).toBe(200);
        expect(response.body.data.messages.length).toBe(1);
        expect(response.body.data.messages[0].text).toBe('First message');
    });

    test('should respect pagination limit', async () => {
        for (let i = 1; i <= 3; i++) {
            await request(app)
                .post('/api/v1/messages')
                .set('x-tenant-id', tenantId)
                .send({
                    tenantId,
                    conversationId: 'limit_conversation',
                    to: '+919876543210',
                    text: `Message ${i}`,
                });
        }

        const response = await request(app)
            .get('/api/v1/messages/conversations/limit_conversation/messages?limit=2')
            .set('x-tenant-id', tenantId);

        expect(response.statusCode).toBe(200);
        expect(response.body.data.messages.length).toBe(2);
        expect(response.body.data.pagination.hasMore).toBe(true);
        expect(response.body.data.pagination.nextCursor).toBeTruthy();
    });

    test('should fetch next page using cursor', async () => {
        for (let i = 1; i <= 3; i++) {
            await request(app)
                .post('/api/v1/messages')
                .set('x-tenant-id', tenantId)
                .send({
                    tenantId,
                    conversationId: 'cursor_conversation',
                    to: '+919876543210',
                    text: `Cursor message ${i}`,
                });
        }

        const firstPage = await request(app)
            .get('/api/v1/messages/conversations/cursor_conversation/messages?limit=2')
            .set('x-tenant-id', tenantId);

        const cursor = firstPage.body.data.pagination.nextCursor;

        const secondPage = await request(app)
            .get(`/api/v1/messages/conversations/cursor_conversation/messages?limit=2&cursor=${cursor}`)
            .set('x-tenant-id', tenantId);

        expect(secondPage.statusCode).toBe(200);
        expect(secondPage.body.data.messages.length).toBe(1);
        expect(secondPage.body.data.messages[0].text).toBe('Cursor message 3');
        expect(secondPage.body.data.pagination.hasMore).toBe(false);
    });

    test('should reject invalid pagination cursor', async () => {
        const response = await request(app)
            .get('/api/v1/messages/conversations/cursor_conversation/messages?cursor=invalid-cursor')
            .set('x-tenant-id', tenantId);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
    });

    test('should not allow another tenant to access conversation messages', async () => {
        await request(app)
            .post('/api/v1/messages')
            .set('x-tenant-id', tenantId)
            .send({
                tenantId,
                conversationId: 'private_conversation',
                to: '+919876543210',
                text: 'Private tenant message',
            });

        const response = await request(app)
            .get('/api/v1/messages/conversations/private_conversation/messages')
            .set('x-tenant-id', 'tenant_002');

        expect(response.statusCode).toBe(200);
        expect(response.body.data.messages.length).toBe(0);
    });


});
