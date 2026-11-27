
import webhookService from './webhook.service.js';
import ApiResponse from '../../utils/ApiResponse.js';

const webhookController = {
    handleProviderWebhook: async (req, res) => {
        const result = await webhookService.handleProviderWebhook(
            req.body
        );

        let message = 'Webhook processed successfully';

        if (result.duplicate) {
            message = 'Duplicate event ignored';
        } else if (result.ignored) {
            message = 'Webhook received but message status was not updated';
        }

        res.status(200).json(
            ApiResponse(200, message, result)
        );
    },
};

export default webhookController;
