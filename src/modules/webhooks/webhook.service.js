
import mongoose from 'mongoose';

import Message from '../messages/message.model.js';
import WebhookEvent from './webhook-event.model.js';

import { MESSAGE_STATUS } from '../../constants/message-status.js';
import ApiError from '../../utils/ApiError.js';

const webhookService = {
    handleProviderWebhook: async (data) => {
        const session = await mongoose.startSession();

        let result;

        try {
            await session.withTransaction(async () => {
                // Check whether this event was already processed
                const existingEvent = await WebhookEvent.findOne({
                    eventId: data.eventId,
                }).session(session);

                if (existingEvent) {
                    result = {
                        duplicate: true,
                        messageUpdated: false,
                    };
                    return;
                }

                // Persist the event
                await WebhookEvent.create(
                    [
                        {
                            eventId: data.eventId,
                            messageId: data.messageId,
                            status: data.status,
                            occurredAt: new Date(data.occurredAt),
                        },
                    ],
                    { session }
                );

                // Find the message
                const message = await Message.findById(
                    data.messageId
                ).session(session);

                if (!message) {
                    result = {
                        duplicate: false,
                        messageUpdated: false,
                        ignored: true,
                    };
                    return;
                }

                const currentStatus = message.status;
                const incomingStatus = data.status;
                const occurredAt = new Date(data.occurredAt);

                const statusRank = {
                    QUEUED: 0,
                    SENT: 1,
                    DELIVERED: 2,
                    READ: 3,
                };

                const currentRank = statusRank[currentStatus];
                const incomingRank = statusRank[incomingStatus];

                const timestampFields = {
                    SENT: 'sentAt',
                    DELIVERED: 'deliveredAt',
                    READ: 'readAt',
                    FAILED: 'failedAt',
                };

                // FAILED is terminal; do not change it later.
                if (currentStatus === MESSAGE_STATUS.FAILED) {
                    result = {
                        duplicate: false,
                        messageUpdated: false,
                        ignored: true,
                    };
                    return;
                }

                // FAILED is accepted only before DELIVERED or READ.
                if (
                    incomingStatus === MESSAGE_STATUS.FAILED &&
                    (currentStatus === MESSAGE_STATUS.DELIVERED ||
                        currentStatus === MESSAGE_STATUS.READ)
                ) {
                    result = {
                        duplicate: false,
                        messageUpdated: false,
                        ignored: true,
                    };
                    return;
                }

                // Ignore status downgrades.
                if (
                    incomingStatus !== MESSAGE_STATUS.FAILED &&
                    incomingRank <= currentRank
                ) {
                    result = {
                        duplicate: false,
                        messageUpdated: false,
                        ignored: true,
                    };
                    return;
                }

                // Ignore events that occurred before the current status.
                const currentTimestamp =
                    message[timestampFields[currentStatus]];

                if (currentTimestamp && occurredAt < currentTimestamp) {
                    result = {
                        duplicate: false,
                        messageUpdated: false,
                        ignored: true,
                    };
                    return;
                }

                message.status = incomingStatus;
                message[timestampFields[incomingStatus]] = occurredAt;

                await message.save({ session });

                result = {
                    duplicate: false,
                    messageUpdated: true,
                    status: incomingStatus,
                };
            });

            return result;
        } catch (error) {
            // Handle concurrent duplicate event requests.
            if (error.code === 11000) {
                return {
                    duplicate: true,
                    messageUpdated: false,
                };
            }

            throw error;
        } finally {
            await session.endSession();
        }
    },
};

export default webhookService;
