# n8n-nodes-vk-messenger

[![npm version](https://img.shields.io/npm/v/n8n-nodes-vk-messenger.svg)](https://www.npmjs.com/package/n8n-nodes-vk-messenger)
[![license](https://img.shields.io/npm/l/n8n-nodes-vk-messenger.svg)](LICENSE)
[![n8n community node](https://img.shields.io/badge/n8n-community%20node-ff6d5a)](https://docs.n8n.io/integrations/community-nodes/)

VK Messenger node and Callback API trigger for [n8n](https://n8n.io). Sends and edits messages with **inline keyboards**, deletes messages, answers callback events and receives events from a VK community.

The package has no runtime dependencies (it does not `require('n8n-workflow')`).

## Installation

### n8n GUI

**Settings → Community nodes → Install** → `n8n-nodes-vk-messenger`.

### npm

```bash
npm install n8n-nodes-vk-messenger
```

### Manual (offline, into a Docker container)

```bash
docker cp n8n-nodes-vk-messenger n8n:/home/node/.n8n/nodes/n8n-nodes-vk-messenger
docker exec n8n sh -c "cd /home/node/.n8n/nodes && npm install ./n8n-nodes-vk-messenger --no-audit --no-fund"
docker restart n8n
```

After the restart the **VK Messenger** node, the **VK Trigger** and the **VK Bot API** credential appear in the editor.

## Credentials

### VK Bot API (`vkBotApi`)

| Field | Required | Description |
|---|---|---|
| **Access Token** | yes | Community access token with the `messages` permission (community → Manage → API usage → Access tokens) |
| **API Version** | no | Defaults to `5.199` |
| **Proxy** | no | HTTP proxy used only for VK requests, e.g. `http://10.0.0.2:1081`. Overrides the global `HTTP_PROXY` / `HTTPS_PROXY` variables |

## Operations

| Operation | VK method | Parameters |
|---|---|---|
| **Send Message** | `messages.send` | `Peer ID`, `Message`, `Inline Keyboard` |
| **Edit Message** | `messages.edit` | `Peer ID`, `Message`, `Inline Keyboard`, `Message ID` or `Conversation Message ID` |
| **Delete Message** | `messages.delete` | `Peer ID`, `Message IDs` |
| **Answer Event** | `messages.sendMessageEventAnswer` | `Event ID`, `User ID`, `Peer ID`, `Event Data` |

`random_id` is generated automatically for `messages.send`.

### Inline keyboard

`Inline Keyboard` accepts the complete keyboard object:

```json
{
  "inline": true,
  "buttons": [
    [{ "action": { "type": "callback", "label": "Router 1", "payload": "h:101" } }],
    [{ "action": { "type": "callback", "label": "Router 2", "payload": "h:102" } }]
  ]
}
```

`payload` is limited to 255 bytes. Pass `{"inline": true, "buttons": []}` to `Edit Message` to remove the keyboard.

## Trigger

**VK Trigger** receives Callback API events (`message_new`, `message_event`). It answers the `confirmation` event with the configured code and returns `ok` for every other event, as VK requires.

Setup:

1. Add the **VK Trigger** to a workflow and activate the workflow.
2. Copy the webhook URL from the node (n8n shows it in the node panel; it looks like `https://<your-n8n>/webhook/<id>`).
3. In the community: **Manage → Callback API** → set the URL, enter the confirmation code shown by VK into the trigger's **Confirmation Code** field, and enable the `message_new` and `message_event` events.
4. Optionally set a **Secret** in both VK and the trigger; events with another secret are ignored.

The trigger outputs the raw VK event, for example:

```json
{ "type": "message_event", "object": { "user_id": 1, "peer_id": 1, "event_id": "abc", "payload": "h:101", "conversation_message_id": 42 }, "group_id": 1 }
```

## Compatibility

- n8n 1.x (community nodes enabled).
- Node.js 18 or newer.

## License

[MIT](LICENSE)
