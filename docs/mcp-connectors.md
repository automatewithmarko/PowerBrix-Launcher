# MCP Connectors

Open **Agents**, select an agent, then choose **MCP Connectors** below Scheduled Tasks. Connections belong to that agent and are available to all of its chats and scheduled runs.

## Add a connector

Browse **62 preset connectors**, search by name, or filter by category. The plus button opens a branded connection sheet. Standard OAuth services open the system browser for sign-in; GitHub and Zapier use a token field with the server already configured. Account region can be selected for Intercom and Amplitude. Only successful MCP initialization and tool discovery produces a Connected status. The Connected filter contains management, permissions, reconnect, and removal.

Canva uses `https://mcp.canva.com/mcp` and OAuth dynamic client registration, verified with a successful HTTP 201 registration on December 4, 2026. It is enabled for normal account sign-in. The separate Canva developer-platform endpoint was unnecessarily restrictive for this use case.

Remaining integration setup is distinguished from provider approval:

- Asana and HubSpot require a pre-registered OAuth client ID and secret. This is one-time client configuration, not an approval request. The existing custom connector supports encrypted registered-client credentials.
- Vercel explicitly supports clients without review through an HTTPS Client ID Metadata Document (CIMD). ElevenLabs advertises CIMD without dynamic registration. Launcher still needs a public metadata URL and a matching callback implementation for these two, rather than vendor approval. No public metadata or website changes have been deployed.
- Figma's automatic registration endpoint rejected the unregistered Launcher client with Forbidden during a live test. The Figma preset remains marked as requiring approval; normal user account sign-in does not remove this client-level restriction.

No provider app secret is embedded in the source.

Choose **Custom connector** for:

- **Remote URL**: enter the MCP endpoint and select Streamable HTTP or legacy SSE. Use HTTPS for remote services, or HTTP for localhost. Authentication can be none, a bearer token, or OAuth sign-in. Custom headers and pre-registered OAuth client information are available under additional options.
- **Local server**: enter an executable and an argument array, plus any environment variables required by the server. Arguments are JSON, such as `["-y", "package-name"]`. Commands are spawned without a shell; the server runs with your OS account’s permissions. Required runtimes and server packages must be available on your computer.
- **Import JSON**: paste a conventional `{"mcpServers": {"name": {"command": "…", "args": [], "env": {}}}}` configuration, or a single remote/local server definition. Up to 16 connectors can be imported at once, with a maximum of 64 saved connections per agent.

OAuth uses the system browser, PKCE, and a state-checked loopback callback. Servers supporting dynamic registration work automatically; servers requiring a registered client can use the additional client settings. Provider account permissions and server-specific authorization requirements still apply. Expired sessions can be signed in again from this page.

## Tool permissions

**Ask every time** pauses before an MCP tool call and displays its name and arguments in the chat for approval. **Allow automatically** authorizes this agent to call the connector’s listed tools without additional prompts. This policy applies equally to chat and scheduled tasks. MCP tool annotations do not bypass this policy.

Disabling a connector closes its session and prevents further calls. Reconnect reinitializes the session; removing a connector also removes its locally saved credentials.

## How the agent uses MCPs

Before each chat or scheduled run, Launcher reconnects enabled connectors and gives the model a summary of their names, IDs, status, and tool counts. It exposes two local harness tools:

1. `mcp_list_tools` discovers actual tool names, descriptions, and JSON argument schemas. It supports connector filtering, search, and pagination so large tool catalogs need not all occupy the model’s context window.
2. `mcp_call_tool` validates the request, applies the connector’s approval policy, and invokes the server through the official MCP SDK. Text and structured results go back to the local model. Server errors remain visible in task activity; mutating calls are never silently retried.

Servers can notify Launcher when their tool list changes. Other agents’ connections cannot be called through this agent’s tool gateway. Sampling, arbitrary server-initiated model requests, and server-triggered permission changes are not enabled.

## Local storage and privacy

Connection configuration, tokens, OAuth registration data, custom headers, and environment values are encrypted with Electron safeStorage using the operating system’s secure storage. The encrypted file lives at `agents/mcp-connections.enc.json` inside your app profile. It survives application updates and is excluded from distribution. No unencrypted fallback is used when secure storage is unavailable. MCP credentials are never added to the model prompt.

The model itself remains local. Calling a remote MCP sends the selected tool arguments to that server, and local MCP processes can communicate with the services you configure. Tool results and descriptions are treated as untrusted data by the agent harness.

Schedules still require Launcher to remain open and the computer awake. Tasks using an ask-first connector wait for your approval; use automatic permission for unattended work you intend to authorize.

## Catalog sources and artwork

`renderer/mcp-presets.js` records official endpoint and documentation links for each preset, checked December 3–5, 2026. These links also power the in-app connection guide. Endpoints and requirements can change. The directory uses unchanged provider site icons downloaded from vendor websites or their cached site favicons, plus the existing BooSend brand asset. `renderer/connector-logos/SOURCES.json` records the source and SHA-256 of each asset. Logos are not recolored or filtered. Marks belong to their respective owners. Catalog entries do not imply partnership.

Live checks: all 32 endpoint URLs responded without credentials. A real Context7 initialize/list-tools exchange returned two tools. OAuth metadata and Canva dynamic registration were checked separately. These checks do not substitute for each user’s complete sign-in or plan permissions.

## December 5 expansion

Added 30 provider-owned presets: Dropbox, Box, Miro, Attio, Close, Granola, Fireflies, Fathom, GitLab, Render, Clerk, Sanity, PayPal, Ahrefs, Firecrawl, Exa, Tavily, DeepWiki, Perplexity, Make, Socket, Contentful, WordPress.com, Brevo, Dovetail, Read AI, Spline, Semrush, Jina AI, and Slack.

Each entry records its official endpoint/docs, authentication mode, original local brand icon, and check date. Provider endpoint and OAuth metadata probes are read-only and do not prove a completed user sign-in. Servers supporting dynamic registration use the existing encrypted OAuth flow. Render, Perplexity, Brevo, Dovetail, Jina and Box have a provider-specific key/token field instead of asking users to find a server URL. Exa and DeepWiki expose public tools with provider rate limits. Slack requires a registered Slack app before sign-in; its card states that remaining integration setup.

Read AI and Contentful include region selection. Connections retain the same agent isolation, approval policies, encrypted persistence and chat/scheduled-task tool gateway. No stored user credential is included in any preset, logo, or source document.
