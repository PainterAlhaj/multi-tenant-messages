
# Multi-Tenant Messaging API

A RESTful messaging backend built with Node.js, Express.js, and MongoDB. It supports multi-tenant message management, conversation pagination, provider webhook processing, idempotency, and message delivery status tracking.

## Features

- Create and retrieve messages with initial `QUEUED` status.
- Tenant-based message isolation using `x-tenant-id`.
- Cursor-based pagination with stable chronological ordering.
- Prevent duplicate webhook event processing using unique event IDs.
- Handle out-of-order events and prevent status downgrades.
- Validate incoming payloads using Zod.
- Store messages and webhook events in MongoDB.
- Monitor API availability through the health endpoint.
- Messages remain stored in MongoDB after server restarts and can be retrieved later.

## Tech Stack

- Node.js
- Express.js 5
- MongoDB & Mongoose
- Zod – Request validation
- Jest & Supertest – Automated testing
- MongoDB Memory Server – Test database
- Morgan – HTTP request logging



## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Health check |
| POST | `/api/v1/messages` | Create a message |
| GET | `/api/v1/messages/:messageId` | Get message by ID |
| GET | `/api/v1/messages/conversations/:conversationId/messages` | Get conversation messages |
| POST | `/api/v1/webhooks/provider` | Process provider webhook events |

## Project Setup

### 1. Clone the repository

```bash
git clone https://github.com/PainterAlhaj/multi-tenant-messages.git
cd multi-tenant-messages
```

**Note:** If you download the ZIP from GitHub, use 
`cd multi-tenant-messages-main`.

### 2. Install dependencies

```bash
npm install
```

### 3. Environment Variables

Create a `.env` file using `.env.example` as a reference.

```env
PORT=8000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/<database-name>
```

Replace the placeholders with your MongoDB Atlas connection details.

### 4. Start the Application

Development:

```bash
npm run dev
```

Production:

```bash
npm start
```

## API Documentation

Base URL: `http://localhost:8000`

### Tenant Header

The following header is required for all message APIs:

```http
x-tenant-id: tenant_001
```

### 1. Create Message

**POST** `/api/v1/messages`

Request body:

```json
{
  "tenantId": "tenant_001",
  "conversationId": "conversation_001",
  "to": "+919876543210",
  "text": "Hello, how are you?"
}
```

Creates a message with initial status `QUEUED`.

### 2. Get Message

**GET** `/api/v1/messages/:messageId`

Retrieves message details and its current status for the specified tenant.

### 3. Get Conversation Messages

**GET** `/api/v1/messages/conversations/:conversationId/messages?limit=20&cursor=<cursor>`

Retrieves conversation messages in chronological order with cursor-based pagination and tenant isolation.

### 4. Provider Webhook

**POST** `/api/v1/webhooks/provider`

Request body:

```json
{
  "eventId": "evt-001",
  "messageId": "MESSAGE_ID",
  "status": "DELIVERED",
  "occurredAt": "2026-10-16T08:30:00.000Z"
}
```

Supported statuses: `SENT`, `DELIVERED`, `READ`, `FAILED`.

**Status Handling Rules:**

- Status progression follows the forward lifecycle.
- Older events cannot downgrade the current status.
- `FAILED` is treated as a terminal status.
- Duplicate events are not processed more than once.

## Database Design

- **Messages:** Stores tenant ID, conversation ID, recipient, message text, current status, and timestamps.
- **Webhook Events:** Stores provider event ID, message ID, status, and occurrence time.
- Compound indexes support tenant-scoped conversation queries and chronological pagination.

## Design Decisions

- **Idempotency:** Unique event IDs prevent duplicate webhook processing, including concurrent duplicate requests.
- **Status progression:** Older events cannot downgrade the current message status. `FAILED` is treated as a terminal status.
- **Tenant isolation:** Message and conversation queries are scoped to the tenant ID.
- **Atomicity:** MongoDB transactions keep webhook event persistence and message updates consistent.
- **Validation:** Zod validates incoming request payloads.
- **Error handling:** Centralized error handling provides consistent API error responses.

## Testing

Run automated tests:

```bash
npm test
```
Run tests with coverage:

```bash
npm test -- --coverage

Tests cover message creation and retrieval, validation, tenant isolation, pagination, webhook processing, duplicate events, concurrent duplicates, out-of-order events, and unknown messages.

## Database Requirements

The application uses MongoDB transactions, so a replica-set-compatible MongoDB deployment is required.

You can use MongoDB Atlas or local MongoDB configured as a replica set. MongoDB Compass is optional.

## Assumptions and Limitations

- Provider webhooks are simulated; no real messaging provider is integrated.
- Tenant identification uses an assignment-level header assumption.
- Webhook events are processed synchronously through the API.
- No background worker, message queue, retry scheduler, or dead-letter queue is implemented.
- Provider webhook signature verification is not included.

For production, authentication, webhook signature verification, background processing, retries, monitoring, and additional security controls would be required.
