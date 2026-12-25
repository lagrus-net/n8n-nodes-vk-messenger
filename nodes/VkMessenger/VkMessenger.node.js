'use strict';

/**
 * VK Messenger node.
 *
 * Operations:
 *  - sendMessage    — messages.send with an optional inline keyboard
 *  - editMessage    — messages.edit (by message_id or conversation message id)
 *  - deleteMessage  — messages.delete
 *  - answerEvent    — messages.sendMessageEventAnswer (callback button pressed)
 *
 * Requests go through helpers.httpRequest, so the proxy from the credential
 * (or the global HTTPS_PROXY) is used. No runtime dependencies.
 */
class VkMessenger {
	constructor() {
		this.description = {
			displayName: 'VK Messenger',
			name: 'vkMessenger',
			icon: 'file:vk.svg',
			group: ['output'],
			version: 1,
			subtitle: '={{ $parameter["operation"] }}',
			description: 'Send and edit VK messages with inline keyboards, delete messages and answer callback events',
			defaults: {
				name: 'VK Messenger',
			},
			inputs: ['main'],
			outputs: ['main'],
			credentials: [
				{
					name: 'vkBotApi',
					required: true,
				},
			],
			properties: [
				{
					displayName: 'Operation',
					name: 'operation',
					type: 'options',
					noDataExpression: true,
					options: [
						{ name: 'Send Message', value: 'sendMessage', action: 'Send a message' },
						{ name: 'Edit Message', value: 'editMessage', action: 'Edit a message' },
						{ name: 'Delete Message', value: 'deleteMessage', action: 'Delete a message' },
						{ name: 'Answer Event', value: 'answerEvent', action: 'Answer a callback event' },
					],
					default: 'sendMessage',
				},
				{
					displayName: 'Peer ID',
					name: 'peerId',
					type: 'string',
					default: '',
					required: true,
					description: 'Destination: user id, chat id (2000000000+) or community id (-...)',
				},
				{
					displayName: 'Message',
					name: 'message',
					type: 'string',
					typeOptions: { rows: 3 },
					default: '',
					displayOptions: { show: { operation: ['sendMessage', 'editMessage'] } },
				},
				{
					displayName: 'Random ID',
					name: 'randomId',
					type: 'string',
					default: '',
					description:
						'VK random_id. Messages with the same random_id are deduplicated by VK. Leave empty for a random value.',
					displayOptions: { show: { operation: ['sendMessage'] } },
				},
				{
					displayName: 'Inline Keyboard',
					name: 'keyboard',
					type: 'json',
					default: {},
					description:
						'Full keyboard object, e.g. {"inline":true,"buttons":[[{"action":{"type":"callback","label":"Host","payload":"h:1"}}]]}',
					displayOptions: { show: { operation: ['sendMessage', 'editMessage'] } },
				},
				{
					displayName: 'Message ID',
					name: 'messageId',
					type: 'string',
					default: '',
					description: 'Message ID returned by messages.send',
					displayOptions: { show: { operation: ['editMessage'] } },
				},
				{
					displayName: 'Conversation Message ID',
					name: 'cmid',
					type: 'string',
					default: '',
					description: 'conversation_message_id from a message_event; used when Message ID is empty',
					displayOptions: { show: { operation: ['editMessage'] } },
				},
				{
					displayName: 'Message IDs',
					name: 'messageIds',
					type: 'string',
					default: '',
					required: true,
					description: 'Comma-separated message IDs',
					displayOptions: { show: { operation: ['deleteMessage'] } },
				},
				{
					displayName: 'Event ID',
					name: 'eventId',
					type: 'string',
					default: '',
					required: true,
					displayOptions: { show: { operation: ['answerEvent'] } },
				},
				{
					displayName: 'User ID',
					name: 'userId',
					type: 'string',
					default: '',
					required: true,
					displayOptions: { show: { operation: ['answerEvent'] } },
				},
				{
					displayName: 'Event Data',
					name: 'eventData',
					type: 'json',
					default: {},
					description: 'Optional event_data, e.g. {"type":"show_snackbar","text":"Готово"}',
					displayOptions: { show: { operation: ['answerEvent'] } },
				},
				{
					displayName: 'Options',
					name: 'options',
					type: 'collection',
					placeholder: 'Add Option',
					default: {},
					options: [
						{
							displayName: 'Timeout (ms)',
							name: 'timeout',
							type: 'number',
							default: 15000,
						},
					],
				},
			],
		};
	}

	async execute() {
		const items = this.getInputData();
		const returnData = [];
		const credentials = await this.getCredentials('vkBotApi');
		const token = credentials.accessToken;
		const apiVersion = String(credentials.apiVersion || '5.199');
		const proxy = credentials.proxy ? String(credentials.proxy).trim() : '';

		for (let i = 0; i < items.length; i++) {
			const operation = this.getNodeParameter('operation', i);
			const peerId = String(this.getNodeParameter('peerId', i, ''));
			const options = this.getNodeParameter('options', i, {});
			const timeout = Number(options.timeout) || 15000;
			const params = {};
			let method = '';

			if (operation === 'sendMessage') {
				method = 'messages.send';
				params.peer_id = peerId;
				params.message = this.getNodeParameter('message', i, '');
				const randomIdRaw = Number(this.getNodeParameter('randomId', i, ''));
				params.random_id =
					Number.isFinite(randomIdRaw) && randomIdRaw !== 0
						? randomIdRaw
						: Math.floor(Math.random() * 2147483647);
				const keyboard = this.getNodeParameter('keyboard', i, {});
				if (keyboard && Object.keys(keyboard).length > 0) {
					params.keyboard = JSON.stringify(keyboard);
				}
			} else if (operation === 'editMessage') {
				method = 'messages.edit';
				params.peer_id = peerId;
				const messageId = String(this.getNodeParameter('messageId', i, ''));
				const cmid = String(this.getNodeParameter('cmid', i, ''));
				if (messageId) {
					params.message_id = Number(messageId);
				} else if (cmid) {
					params.cmid = Number(cmid);
				} else {
					throw new Error('VK Messenger: messageId or cmid is required for editMessage');
				}
				params.message = this.getNodeParameter('message', i, '');
				const keyboard = this.getNodeParameter('keyboard', i, {});
				if (keyboard && Object.keys(keyboard).length > 0) {
					params.keyboard = JSON.stringify(keyboard);
				}
			} else if (operation === 'deleteMessage') {
				method = 'messages.delete';
				params.peer_id = peerId;
				params.message_ids = String(this.getNodeParameter('messageIds', i, ''));
			} else if (operation === 'answerEvent') {
				method = 'messages.sendMessageEventAnswer';
				params.event_id = String(this.getNodeParameter('eventId', i, ''));
				params.user_id = String(this.getNodeParameter('userId', i, ''));
				params.peer_id = peerId;
				const eventData = this.getNodeParameter('eventData', i, {});
				if (eventData && Object.keys(eventData).length > 0) {
					params.event_data = JSON.stringify(eventData);
				}
			} else {
				throw new Error(`VK Messenger: unknown operation ${operation}`);
			}

			params.access_token = token;
			params.v = apiVersion;

			const form = new URLSearchParams();
			for (const key of Object.keys(params)) {
				const value = params[key];
				if (value === undefined || value === null || value === '') continue;
				form.append(key, String(value));
			}

			const requestOptions = {
				method: 'POST',
				url: `https://api.vk.com/method/${method}`,
				headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
				body: form.toString(),
				timeout,
			};
			if (proxy) {
				requestOptions.proxy = proxy;
			}

			try {
				const response = await this.helpers.httpRequest(requestOptions);
				if (response && response.error) {
					throw new Error(`VK API error ${response.error.error_code}: ${response.error.error_msg}`);
				}
				returnData.push({
					json: { ok: true, method, response: response ? response.response : null },
					pairedItem: { item: i },
				});
			} catch (error) {
				const message = error && error.message ? error.message : String(error);
				if (this.continueOnFail()) {
					returnData.push({ json: { error: message }, pairedItem: { item: i } });
					continue;
				}
				throw error;
			}
		}

		return [returnData];
	}
}

module.exports = { VkMessenger };
