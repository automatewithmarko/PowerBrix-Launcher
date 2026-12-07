# Hermes Agent + PowerBrix Launcher

Release: Hermes Agent Integration.

In **Plugins**, install **Hermes**, then select **Configure** on its card. Choose an installed language model in **Hermes Configuration**. The installed control sits on the right of the card, with Configure on the left. Hermes starts its local model transport internally, so the API plugin does not need to be installed. Click **Connect Hermes** to save a PowerBrix provider and select it as Hermes's default model. Launcher attempts to restart an identified running gateway using the official, profile-scoped `hermes gateway restart --detach` command. It checks for a new live gateway PID before reporting success. Busy gateways, older CLI versions, missing executables, Windows WSL installations without a native CLI, and standalone terminal sessions fall back to a clear manual-restart message. It never sends process-kill signals or forces an active session to stop. Use Restart Hermes to retry after a task finishes. This configures an existing Hermes installation; it does not install Hermes or start an agent for you.

The default configuration folder on Mac/Linux is `$HERMES_HOME` when present, otherwise `~/.hermes`. Use **Choose folder** for another active profile, a portable installation or a Windows/WSL profile. Connection writes only `config.yaml`, backs up the previous file, preserves unrelated providers/settings and YAML comments, and uses private file permissions where supported. Invalid YAML and symlinked config files are rejected rather than overwritten. No actual user Hermes configuration was changed during development; tests use temporary folders.

The named provider uses OpenAI Chat Completions at Launcher's current localhost base URL, the real local API key, the installed model ID and a context window read from the installed GGUF checkpoint, capped at 65,536 tokens. Hermes requires at least 64,000 tokens; shorter or unrecognized checkpoints cannot be configured for Hermes. Generation is configured without streaming for reliable tool calls. The API also supports SSE responses, with tool-call chunks delivered when the local engine completes the turn; tool arguments are not streamed token by token.

**Manual setup** shows individually copyable endpoint, key and model ID plus a configuration snippet. Keys stay masked until revealed; copy actions use the real key. Merge copied YAML into the active profile instead of replacing an unrelated full configuration. If the API key is regenerated or the API switches ports because its normal port is occupied, reconnect Hermes to refresh its saved endpoint/key. Your API configuration is local user data and is not bundled into source or installers.

## How requests work

1. Hermes sends an authenticated `/v1/chat/completions` request with its messages and function tools.
2. Launcher verifies the key and installed model, waits for a free engine, and loads the model if stopped.
3. The model returns text or structured `tool_calls`. The Launcher API never executes client-supplied functions.
4. Hermes executes its own tools, then sends their results back as `role: tool` messages with matching tool-call IDs.
5. Launcher forwards those results to the model for the next turn.

Tool call/result groups are preserved, not silently converted to plain chat or split during trimming. Requests that do not fit the engine context return an actionable HTTP 400. Tool schemas and system prompts consume context too: large Hermes toolsets can exceed the current window before a conversation starts. Limit active Hermes tools/instructions in that case. The API starts the native engine with the same context it advertises, verifies the served context, and preserves that request during CPU fallback. Ordinary Launcher chats retain their separate 8K default. Tool-calling quality depends on the selected model and its native chat template; this integration does not make a base/non-tool model agent-capable. Vision inputs are not added by this integration.

Keep the computer awake and Launcher open. The API binds only to `127.0.0.1`, requires its key, and does not accept browser cross-origin requests. Hermes must run on the same computer. For Windows + WSL, use mirrored networking so WSL can reach the Windows localhost service; a remote VPS cannot use this loopback address. Hermes tools, auxiliary providers and existing fallback routes retain their own configuration and may use the network or other services. This connection selects the main local inference provider; it does not claim to make every Hermes tool or existing fallback local.

## Verification

124 Node tests pass, including JSON and SSE tool-call round trips, tool-result validation, direct inference forwarding, context overflow, config backups/comment preservation, key rotation, private permissions, symlink rejection, masked previews and real-value copies. These are protocol and configuration tests with controlled engine responses. A real Hermes AIAgent conversation also completed through the Launcher API using the installed Gemma checkpoint, in an isolated test profile with no user chat changes. Its final response completed without an error. Native function-call/result generation was separately verified against the same checkpoint.

## References

- [Hermes custom provider configuration](https://hermes-agent.nousresearch.com/docs/integrations/providers)
- [Hermes configuration example](https://github.com/NousResearch/hermes-agent/blob/main/cli-config.yaml.example)
- [Microsoft WSL networking](https://learn.microsoft.com/en-us/windows/wsl/networking)

Hermes logo: original `website/static/img/logo.png` from the NousResearch/hermes-agent source checkout, copied without modification to `renderer/model-logos/hermes-original.png`. Hermes Agent is a separate project by Nous Research.

### Context correction (v0.1.21)

The original integration advertised and configured 8K, below Hermes's 64K minimum. On startup, an existing matching PowerBrix Hermes configuration is upgraded to the checkpoint-supported API window, with a backup and supported gateway restart. No models or conversations are deleted. Gemma 4 E4B was tested on the connected 24 GB Mac: its GGUF reports 131,072 trained context tokens; the engine confirmed a 65,536-token runtime and completed real text generation plus a native function-call/result round trip.
