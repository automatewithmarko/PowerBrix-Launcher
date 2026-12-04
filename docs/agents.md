# PowerBrix Agents (local preview)

Install **Agents** from Plugins, open Agents in the sidebar, and create an agent. Choose a downloaded text model, give it instructions, and enable its tools. Image and video models are not chat agents.

Each agent has independent chats, an editable memory collection, a local workspace, schedules, and its own isolated browser session. Skills from your existing Skills library can be enabled per agent. All inference goes through Launcher’s existing local engine. No hosted model key, n8n account, or cloud agent service is required.

## Chats and memory

Start as many separate chats as you need. Relevant past conversations and saved memories are retrieved automatically when a task begins. The agent can search them again during a task. Ask it to remember a fact or preference, or add and edit facts directly in Memory. Explicit “Remember this” requests are saved by the runner even if a small model skips the memory tool. A model-created memory must contain an exact supporting quote from one of your user messages. Other agents do not see this agent’s memory or chats.

Chats and task activity remain in the profile’s `agents/data.json`, outside the installation directory, so updating the application does not replace them. Agent workspace files are under `agents/<agent-id>/workspace`. Files may only be read and written inside that directory. Opening a browser, searching online, and interacting with sites naturally contact those websites; conversation inference stays local.

## Browser automation

Browser-enabled agents can open public websites, read page text and controls, click, type, and select fields. The browser is embedded in a panel on the right side of Launcher. Opening it, or an agent using it, hides the chat-history sidebar and resizes the conversation. Close the panel to restore the sidebar. The browser button lives in the top-right toolbar; the workspace folder button is next to the model name in the composer. Each agent uses its own Chromium session, separate from your Chrome profile. You can log in manually inside the panel. The address bar accepts website addresses and web searches; a start page, loading indicator, navigation buttons, and recoverable error states replace the old blank window.

Every browser click, text entry, and selection pauses for approval in Activity. Approval covers that exact proposed action, not all future actions. Denied actions are returned to the model as denied. References expire when a new snapshot is taken or navigation changes the page. A smaller model can also use an exact, unique control label from the current snapshot. Password, verification-code, and payment-card entry is left to the user. Browser downloads and arbitrary JavaScript from the model are unavailable. Private network and local-file destinations are blocked.

This is a DOM-based browser toolset, not pixel-based computer control. Some sites with embedded frames, bot protection, or unusual controls may need manual help.

### Tabs and layout

Open tabs with the plus button, switch by clicking a tab, and close each tab independently. The agent can list, open, switch, and close tabs using `browser_tabs`, and target reads, navigation, and actions with a tab ID. Closing a tab through an agent requires approval. Each agent’s tabs are isolated from other agents; a pending action remains bound to its original tab if you switch tabs. Up to 24 tabs can be open per agent.

Drag the divider between chat and browser to resize them. The actual embedded page resizes and reflows continuously during the drag. Your preferred split is saved locally and reapplied after interface redraws. The chat sidebar can be opened while browsing: it docks when there is sufficient room and becomes a drawer over chat and browser in a narrow layout. Arrow keys also resize a focused divider. Browser content fills the panel, with outer document margins removed and scrollbars hidden while wheel, trackpad, and keyboard scrolling remain available. Website-specific internal layout spacing is retained.

## Schedules

Create one-time, hourly, daily (every 24 hours), or weekly (every 7 days) tasks in Schedules, or ask your agent to propose one in chat and approve it in Activity. The first run uses the local date and time you enter. Launcher checks due tasks every 15 seconds while open. Each scheduled run gets its own chat and activity history. Tasks queue behind other inference or scans instead of competing for the engine.

Keep Launcher open and your computer awake. This preview does not install an operating-system background service. Missed recurring tasks are caught up once rather than replaying every missed occurrence. Overlapping runs of the same schedule are not duplicated. A task interrupted by quitting is marked interrupted on restart and is not silently repeated. Browser actions on scheduled tasks still require approval.

## Model execution

Use an instruction-following model capable of tool use. Native OpenAI-style tool calls are preferred; a structured JSON tool protocol is available for engines whose templates reject native tool schemas. Smaller models vary in their ability to follow multi-step instructions. Compatibility with local inference alone does not guarantee reliable agent behavior.

The runner bounds context, tool output, steps (18), and total run time (30 minutes). It compacts older tool-result groups without separating calls from their results. Errors and truncated model responses are reported rather than presented as successful work. Unresolved tool failures are appended to the response and kept in Activity even if the model produces a confident final answer. Stopping a task cancels inference and pending approval. Models are unloaded when a run ends, and application shutdown cancels outstanding work.

The implementation is a native Launcher integration inspired by the local agent pattern, not an embedded n8n workflow server. No Nod source code or cloud connection system is included.
