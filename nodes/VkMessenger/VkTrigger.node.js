'use strict';

/**
 * VK Callback API trigger.
 *
 * VK sends a POST for every event. The community settings require:
 *  - the confirmation code to be echoed back on the "confirmation" event,
 *  - a fast "ok" answer for every other event.
 *
 * Registration of the webhook URL is done manually in the community settings,
 * so this trigger has no webhook registration methods.
 */
class VkTrigger {
	constructor() {
		this.description = {
			displayName: 'VK Trigger',
			name: 'vkTrigger',
			icon: 'file:vk.svg',
			group: ['trigger'],
			version: 1,
			description: 'Starts the workflow on VK Callback API events',
			defaults: {
				name: 'VK Trigger',
			},
			inputs: [],
			outputs: ['main'],
			credentials: [
				{
					name: 'vkBotApi',
					required: true,
				},
			],
			webhooks: [
				{
					name: 'default',
					httpMethod: 'POST',
					responseMode: 'onReceived',
					path: 'webhook',
				},
			],
			properties: [
				{
					displayName: 'Confirmation Code',
					name: 'confirmationCode',
					type: 'string',
					default: '',
					required: true,
					description: 'Code from the Callback API settings of the community',
				},
				{
					displayName: 'Secret',
					name: 'secret',
					type: 'string',
					default: '',
					description: 'Optional secret key; events with another secret are ignored',
				},
				{
					displayName: 'Allowed User IDs',
					name: 'allowedUserIds',
					type: 'string',
					default: '',
					placeholder: '804260493, 123456789',
					description:
						'Comma-separated VK user IDs the bot answers. The event carries the computed vkAllowed flag. Leave empty to allow everyone.',
				},
			],
		};
	}

	async webhook() {
		const req = this.getRequestObject();
		const res = this.getResponseObject();
		const body = req.body || {};
		const secret = this.getNodeParameter('secret', '');

		if (secret && body.secret !== secret) {
			res.status(200).send('ok');
			return { noWebhookResponse: true };
		}

		if (body.type === 'confirmation') {
			res.status(200).send(String(this.getNodeParameter('confirmationCode', '')));
			return { noWebhookResponse: true };
		}

		if (body.type === 'message_new' || body.type === 'message_event') {
			const allowedRaw = String(this.getNodeParameter('allowedUserIds', ''));
			const allowedIds = allowedRaw
				.split(',')
				.map((id) => id.trim())
				.filter(Boolean);
			const object = body.object || {};
			const userId = String(object.user_id || (object.message && object.message.from_id) || '');
			const vkAllowed = allowedIds.length === 0 || allowedIds.includes(userId);

			res.status(200).send('ok');
			return {
				workflowData: [[{ json: { ...body, vkUserId: userId, vkAllowed } }]],
				noWebhookResponse: true,
			};
		}

		res.status(200).send('ok');
		return { noWebhookResponse: true };
	}
}

module.exports = { VkTrigger };
