'use strict';

/**
 * Credential for the VK Messenger node and trigger.
 *
 * The token is a community (group) access token with the "messages" permission.
 * The proxy field is passed to helpers.httpRequest and overrides the global
 * HTTP_PROXY / HTTPS_PROXY environment variables.
 */
class VkBotApi {
	constructor() {
		this.name = 'vkBotApi';
		this.displayName = 'VK Bot API';
		this.documentationUrl = 'https://dev.vk.com/api/bots/getting-started';
		this.properties = [
			{
				displayName: 'Access Token',
				name: 'accessToken',
				type: 'string',
				typeOptions: { password: true },
				default: '',
				required: true,
				description: 'Community access token with the messages permission',
			},
			{
				displayName: 'API Version',
				name: 'apiVersion',
				type: 'string',
				default: '5.199',
				description: 'VK API version',
			},
			{
				displayName: 'Proxy',
				name: 'proxy',
				type: 'string',
				default: '',
				placeholder: 'http://192.168.77.72:1081',
				description:
					'Optional HTTP proxy for VK API requests. Takes precedence over the global HTTP_PROXY / HTTPS_PROXY environment variables.',
			},
		];
	}
}

module.exports = { VkBotApi };
