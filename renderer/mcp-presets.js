(function(root){const presets=[
  {
    "id": "stripe",
    "name": "Stripe",
    "category": "Sales & finance",
    "description": "Search customers, inspect payments, and manage your Stripe business.",
    "url": "https://mcp.stripe.com",
    "docs": "https://docs.stripe.com/mcp",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/stripe-original.ico",
    "checked": "2026-12-03"
  },
  {
    "id": "boosend",
    "name": "BooSend",
    "category": "Sales & finance",
    "description": "Manage conversations, build automations, and turn social engagement into sales.",
    "url": "https://mcp.boosend.ai/mcp/server",
    "docs": "https://boosend.ai",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/boosend.svg",
    "checked": "2026-12-03"
  },
  {
    "id": "notion",
    "name": "Notion",
    "category": "Productivity",
    "description": "Find knowledge, read pages, and keep your team’s workspace up to date.",
    "url": "https://mcp.notion.com/mcp",
    "docs": "https://developers.notion.com/guides/mcp/overview",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/notion-original.png",
    "checked": "2026-12-03"
  },
  {
    "id": "canva",
    "name": "Canva",
    "category": "Creative",
    "description": "Create designs and work with your Canva assets and brand materials.",
    "url": "https://mcp.canva.com/mcp",
    "docs": "https://mcp.canva.com/.well-known/oauth-authorization-server",
    "auth": "oauth",
    "note": "Sign in with Canva and choose the access to grant. Launcher automatically registers its OAuth client; no developer-app configuration is needed.",
    "logo": "connector-logos/canva-original.jpg",
    "checked": "2026-12-04"
  },
  {
    "id": "github",
    "name": "GitHub",
    "category": "Developer tools",
    "description": "Explore repositories, work with issues, and review pull requests.",
    "url": "https://api.githubcopilot.com/mcp/",
    "docs": "https://github.com/github/github-mcp-server",
    "auth": "bearer",
    "note": "Use a fine-grained GitHub personal access token with access only to the repositories you need.",
    "logo": "connector-logos/github-original.ico",
    "checked": "2026-12-03"
  },
  {
    "id": "linear",
    "name": "Linear",
    "category": "Productivity",
    "description": "Find issues, plan projects, and keep your engineering work moving.",
    "url": "https://mcp.linear.app/mcp",
    "docs": "https://linear.app/docs/mcp",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/linear-original.ico",
    "checked": "2026-12-03"
  },
  {
    "id": "atlassian",
    "name": "Atlassian",
    "category": "Productivity",
    "description": "Connect Jira work and Confluence knowledge to your agent.",
    "url": "https://mcp.atlassian.com/v2/mcp",
    "docs": "https://support.atlassian.com/atlassian-rovo-mcp-server/docs/get-started-with-the-atlassian-remote-mcp-server/",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/atlassian-original.png",
    "checked": "2026-12-03"
  },
  {
    "id": "asana",
    "name": "Asana",
    "category": "Productivity",
    "description": "Organize projects, check deadlines, and coordinate tasks across teams.",
    "url": "https://mcp.asana.com/v2/mcp",
    "docs": "https://developers.asana.com/docs/connecting-mcp-clients-to-asanas-v2-server",
    "auth": "setup",
    "note": "Asana requires a pre-registered OAuth client ID and secret. This is a one-time integration setup, not a provider approval request.",
    "logo": "connector-logos/asana-original.ico",
    "checked": "2026-12-04"
  },
  {
    "id": "hubspot",
    "name": "HubSpot",
    "category": "Sales & finance",
    "description": "Look up CRM records, understand your pipeline, and follow up with leads.",
    "url": "https://mcp.hubspot.com",
    "docs": "https://developers.hubspot.com/ai-tools/mcp",
    "auth": "setup",
    "note": "HubSpot requires an MCP connector client ID and secret. This is a one-time integration setup, not a provider approval request.",
    "logo": "connector-logos/hubspot-original.png",
    "checked": "2026-12-04"
  },
  {
    "id": "intercom",
    "name": "Intercom",
    "category": "Sales & finance",
    "description": "Search customer conversations and act on support context.",
    "url": "https://mcp.intercom.com/mcp",
    "docs": "https://www.intercom.com/help/en/articles/11461635-add-mcp-connectors-for-popular-apps-or-custom-mcps",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/intercom-original.png",
    "checked": "2026-12-03",
    "regions": [
      [
        "us",
        "United States",
        "https://mcp.intercom.com/mcp"
      ],
      [
        "eu",
        "Europe",
        "https://mcp.eu.intercom.com/mcp"
      ]
    ]
  },
  {
    "id": "monday",
    "name": "monday.com",
    "category": "Productivity",
    "description": "Manage boards, update work items, and track team progress.",
    "url": "https://mcp.monday.com/mcp",
    "docs": "https://developer.monday.com/api-reference/docs/integrate-with-monday-mcp",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/monday-original.png",
    "checked": "2026-12-03"
  },
  {
    "id": "clickup",
    "name": "ClickUp",
    "category": "Productivity",
    "description": "Bring tasks, documents, and project updates into your conversations.",
    "url": "https://mcp.clickup.com/mcp",
    "docs": "https://help.clickup.com/hc/en-us/articles/33335772678423-What-is-ClickUp-MCP",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/clickup-original.png",
    "checked": "2026-12-03"
  },
  {
    "id": "todoist",
    "name": "Todoist",
    "category": "Productivity",
    "description": "Capture tasks, organize priorities, and stay on top of your day.",
    "url": "https://ai.todoist.net/mcp",
    "docs": "https://developer.todoist.com/api/v1/",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/todoist-original.png",
    "checked": "2026-12-03"
  },
  {
    "id": "airtable",
    "name": "Airtable",
    "category": "Productivity",
    "description": "Explore bases and manage the structured information behind your operations.",
    "url": "https://mcp.airtable.com/mcp",
    "docs": "https://support.airtable.com/docs/using-the-airtable-mcp-server",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/airtable-original.png",
    "checked": "2026-12-03"
  },
  {
    "id": "figma",
    "name": "Figma",
    "category": "Creative",
    "description": "Bring design files and layout context into your agent’s workflow.",
    "url": "https://mcp.figma.com/mcp",
    "docs": "https://www.figma.com/mcp-catalog/",
    "auth": "approval",
    "note": "Figma’s remote server accepts approved clients. PowerBrix must be approved by Figma before this connection can be enabled.",
    "logo": "connector-logos/figma-original.png",
    "checked": "2026-12-03"
  },
  {
    "id": "elevenlabs",
    "name": "ElevenLabs",
    "category": "Creative",
    "description": "Generate speech and media, work with voices, and manage voice agents.",
    "url": "https://api.elevenlabs.io/v1/mcp",
    "docs": "https://elevenlabs.io/docs/eleven-api/resources/mcp-server",
    "auth": "setup",
    "note": "PowerBrix must first host its public OAuth client metadata document so ElevenLabs can identify the Launcher during account sign-in. This is integration setup, not provider approval.",
    "logo": "connector-logos/elevenlabs-original.png",
    "checked": "2026-12-04"
  },
  {
    "id": "supabase",
    "name": "Supabase",
    "category": "Developer tools",
    "description": "Explore projects, query databases, and build your backend with your agent.",
    "url": "https://mcp.supabase.com/mcp",
    "docs": "https://supabase.com/docs/guides/ai-tools/mcp",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/supabase-original.png",
    "checked": "2026-12-03"
  },
  {
    "id": "neon",
    "name": "Neon",
    "category": "Developer tools",
    "description": "Inspect Postgres databases and manage development branches.",
    "url": "https://mcp.neon.tech/mcp",
    "docs": "https://neon.com/docs/ai/neon-mcp-server",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/neon-original.png",
    "checked": "2026-12-03"
  },
  {
    "id": "prisma",
    "name": "Prisma",
    "category": "Developer tools",
    "description": "Manage databases, inspect schemas, and work with your Prisma workspace.",
    "url": "https://mcp.prisma.io/mcp",
    "docs": "https://www.prisma.io/docs/ai/tools/mcp-server",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/prisma-original.png",
    "checked": "2026-12-03"
  },
  {
    "id": "sentry",
    "name": "Sentry",
    "category": "Developer tools",
    "description": "Investigate errors and understand what went wrong in your application.",
    "url": "https://mcp.sentry.dev/mcp",
    "docs": "https://docs.sentry.io/product/sentry-mcp/",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/sentry-original.png",
    "checked": "2026-12-03"
  },
  {
    "id": "cloudflare",
    "name": "Cloudflare",
    "category": "Developer tools",
    "description": "Work with Workers bindings, storage resources, and your Cloudflare account.",
    "url": "https://bindings.mcp.cloudflare.com/mcp",
    "docs": "https://developers.cloudflare.com/agents/model-context-protocol/mcp-servers-for-cloudflare/",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/cloudflare-original.png",
    "checked": "2026-12-03"
  },
  {
    "id": "netlify",
    "name": "Netlify",
    "category": "Developer tools",
    "description": "Build, deploy, and manage your sites and Netlify projects.",
    "url": "https://mcp.netlify.com/mcp",
    "docs": "https://docs.netlify.com/build/build-with-ai/agent-setup-guides/agent-setup-overview/",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/netlify-original.ico",
    "checked": "2026-12-03"
  },
  {
    "id": "vercel",
    "name": "Vercel",
    "category": "Developer tools",
    "description": "Inspect deployments, search projects, and work with your Vercel team.",
    "url": "https://mcp.vercel.com",
    "docs": "https://vercel.com/docs/agent-resources/vercel-mcp",
    "auth": "setup",
    "note": "Vercel supports sign-in without a review. PowerBrix must first host its public OAuth client metadata document; no customer API key is needed.",
    "logo": "connector-logos/vercel-original.png",
    "checked": "2026-12-04"
  },
  {
    "id": "webflow",
    "name": "Webflow",
    "category": "Creative",
    "description": "Work with site content, collections, and Webflow projects.",
    "url": "https://mcp.webflow.com/mcp",
    "docs": "https://developers.webflow.com/mcp/reference/overview",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/webflow-original.png",
    "checked": "2026-12-03"
  },
  {
    "id": "posthog",
    "name": "PostHog",
    "category": "Analytics",
    "description": "Explore product analytics, feature flags, and customer behavior.",
    "url": "https://mcp.posthog.com/mcp",
    "docs": "https://posthog.com/docs/model-context-protocol",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/posthog-original.svg",
    "checked": "2026-12-03"
  },
  {
    "id": "amplitude",
    "name": "Amplitude",
    "category": "Analytics",
    "description": "Ask questions about product usage, funnels, and your growth metrics.",
    "url": "https://mcp.amplitude.com/mcp",
    "docs": "https://amplitude.com/docs/amplitude-ai/amplitude-mcp",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/amplitude-original.png",
    "checked": "2026-12-03",
    "regions": [
      [
        "us",
        "United States",
        "https://mcp.amplitude.com/mcp"
      ],
      [
        "eu",
        "Europe",
        "https://mcp.eu.amplitude.com/mcp"
      ]
    ]
  },
  {
    "id": "mixpanel",
    "name": "Mixpanel",
    "category": "Analytics",
    "description": "Analyze user journeys, conversion, and retention in your products.",
    "url": "https://mcp.mixpanel.com/mcp",
    "docs": "https://docs.mixpanel.com/docs/mcp",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/mixpanel-original.svg",
    "checked": "2026-12-03"
  },
  {
    "id": "huggingface",
    "name": "Hugging Face",
    "category": "Research",
    "description": "Discover models, datasets, papers, and machine learning resources.",
    "url": "https://huggingface.co/mcp?login",
    "docs": "https://huggingface.co/docs/hub/en/hf-mcp-server",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/huggingface-original.ico",
    "checked": "2026-12-03"
  },
  {
    "id": "apify",
    "name": "Apify",
    "category": "Research",
    "description": "Gather web data and run specialized scraping and research tools.",
    "url": "https://mcp.apify.com/",
    "docs": "https://docs.apify.com/mcp",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/apify-original.png",
    "checked": "2026-12-03"
  },
  {
    "id": "resend",
    "name": "Resend",
    "category": "Sales & finance",
    "description": "Send email and manage contacts, domains, and broadcasts.",
    "url": "https://mcp.resend.com/mcp",
    "docs": "https://github.com/resend/resend-mcp",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant.",
    "logo": "connector-logos/resend-original.png",
    "checked": "2026-12-03"
  },
  {
    "id": "context7",
    "name": "Context7",
    "category": "Research",
    "description": "Get current library documentation and practical code examples.",
    "url": "https://mcp.context7.com/mcp",
    "docs": "https://github.com/upstash/context7",
    "auth": "none",
    "note": "Public access is rate-limited by the provider.",
    "logo": "connector-logos/context7-original.png",
    "checked": "2026-12-03"
  },
  {
    "id": "zapier",
    "name": "Zapier",
    "category": "Productivity",
    "description": "Connect your agent to the apps and actions you choose in Zapier.",
    "url": "https://mcp.zapier.com/api/v1/connect",
    "docs": "https://docs.zapier.com/mcp/home",
    "auth": "bearer",
    "note": "Create a connection token at mcp.zapier.com for your Zapier MCP server, then paste it here. Zapier currently reserves OAuth for its supported client list.",
    "logo": "connector-logos/zapier-original.ico",
    "checked": "2026-12-03"
  },
  {
    "id": "dropbox",
    "name": "Dropbox",
    "category": "Productivity",
    "description": "Find files, read documents, and organize the work stored in your Dropbox.",
    "url": "https://mcp.dropbox.com/mcp",
    "docs": "https://help.dropbox.com/integrations/connect-dropbox-mcp-server",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant. Your provider’s plan and workspace permissions apply.",
    "logo": "connector-logos/dropbox-original.png",
    "checked": "2026-12-05",
    "site": "https://dropbox.com",
    "verification": {
      "httpStatus": 401,
      "dynamicRegistrationAdvertised": true
    }
  },
  {
    "id": "box",
    "name": "Box",
    "category": "Productivity",
    "description": "Search your company files and work with documents you can access in Box.",
    "url": "https://mcp.box.com",
    "docs": "https://support.box.com/hc/en-us/articles/43847256139923-Managing-Box-MCP-Servers",
    "auth": "bearer",
    "note": "Paste a Box OAuth access token. Box organization permissions and application settings still apply; access tokens expire and may need replacing.",
    "logo": "connector-logos/box-original.png",
    "checked": "2026-12-05",
    "site": "https://box.com",
    "verification": {
      "httpStatus": 401,
      "dynamicRegistrationAdvertised": false
    },
    "credentialLabel": "Box access token"
  },
  {
    "id": "miro",
    "name": "Miro",
    "category": "Creative",
    "description": "Read boards, explore diagrams, and turn team ideas into visual plans.",
    "url": "https://mcp.miro.com/",
    "docs": "https://developers.miro.com/docs/miro-mcp-server-frequently-asked-questions",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant. Your provider’s plan and workspace permissions apply.",
    "logo": "connector-logos/miro-original.png",
    "checked": "2026-12-05",
    "site": "https://miro.com",
    "verification": {
      "httpStatus": 401,
      "dynamicRegistrationAdvertised": true
    }
  },
  {
    "id": "attio",
    "name": "Attio",
    "category": "Sales & finance",
    "description": "Search CRM records, update opportunities, and keep customer context organized.",
    "url": "https://mcp.attio.com/mcp",
    "docs": "https://attio.com/help/reference/how-to-guides/attio-mcp-prompts-and-best-practices",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant. Your provider’s plan and workspace permissions apply.",
    "logo": "connector-logos/attio-original.png",
    "checked": "2026-12-05",
    "site": "https://attio.com",
    "verification": {
      "httpStatus": 405,
      "dynamicRegistrationAdvertised": true
    }
  },
  {
    "id": "close",
    "name": "Close",
    "category": "Sales & finance",
    "description": "Research leads, update your pipeline, and act on sales conversations.",
    "url": "https://mcp.close.com/mcp",
    "docs": "https://help.close.com/integrations/close-mcp-server",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant. Your provider’s plan and workspace permissions apply.",
    "logo": "connector-logos/close-original.png",
    "checked": "2026-12-05",
    "site": "https://close.com",
    "verification": {
      "httpStatus": 401,
      "dynamicRegistrationAdvertised": true
    }
  },
  {
    "id": "granola",
    "name": "Granola",
    "category": "Productivity",
    "description": "Find meeting notes, recall decisions, and follow up on what your team discussed.",
    "url": "https://mcp.granola.ai/mcp",
    "docs": "https://www.granola.ai/mcp",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant. Your provider’s plan and workspace permissions apply.",
    "logo": "connector-logos/granola-original.png",
    "checked": "2026-12-05",
    "site": "https://granola.ai",
    "verification": {
      "httpStatus": 405,
      "dynamicRegistrationAdvertised": true
    }
  },
  {
    "id": "fireflies",
    "name": "Fireflies",
    "category": "Productivity",
    "description": "Search meeting transcripts and pull out decisions, questions, and action items.",
    "url": "https://api.fireflies.ai/mcp",
    "docs": "https://guide.fireflies.ai/articles/8272956938-learn-about-the-fireflies-mcp-server-model-context-protocol",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant. Your provider’s plan and workspace permissions apply.",
    "logo": "connector-logos/fireflies-original.png",
    "checked": "2026-12-05",
    "site": "https://fireflies.ai",
    "verification": {
      "httpStatus": 401,
      "dynamicRegistrationAdvertised": true
    }
  },
  {
    "id": "fathom",
    "name": "Fathom",
    "category": "Productivity",
    "description": "Use your meeting recordings, summaries, and transcripts as context for your agent.",
    "url": "https://api.fathom.ai/mcp",
    "docs": "https://developers.fathom.ai/",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant. Your provider’s plan and workspace permissions apply.",
    "logo": "connector-logos/fathom-original.png",
    "checked": "2026-12-05",
    "site": "https://fathom.ai",
    "verification": {
      "httpStatus": 405,
      "dynamicRegistrationAdvertised": true
    }
  },
  {
    "id": "gitlab",
    "name": "GitLab",
    "category": "Developer tools",
    "description": "Explore repositories, track issues, and work with merge requests and project context.",
    "url": "https://gitlab.com/api/v4/mcp",
    "docs": "https://docs.gitlab.com/user/gitlab_duo/model_context_protocol/mcp_server/",
    "auth": "oauth",
    "note": "Sign in with GitLab. Your account and namespace must meet GitLab’s MCP and Duo availability requirements.",
    "logo": "connector-logos/gitlab-original.png",
    "checked": "2026-12-05",
    "site": "https://gitlab.com",
    "verification": {
      "httpStatus": 401,
      "dynamicRegistrationAdvertised": true
    }
  },
  {
    "id": "render",
    "name": "Render",
    "category": "Developer tools",
    "description": "Inspect services and logs, query databases, and manage application deployments.",
    "url": "https://mcp.render.com/mcp",
    "docs": "https://render.com/docs/mcp-server",
    "auth": "bearer",
    "note": "Paste a Render API key with access to the workspace you want your agent to manage.",
    "logo": "connector-logos/render-original.png",
    "checked": "2026-12-05",
    "site": "https://render.com",
    "verification": {
      "httpStatus": 401,
      "dynamicRegistrationAdvertised": false
    },
    "credentialLabel": "Render API key"
  },
  {
    "id": "clerk",
    "name": "Clerk",
    "category": "Developer tools",
    "description": "Work with your Clerk applications and users, and find SDK implementation guidance.",
    "url": "https://mcp.clerk.com/mcp",
    "docs": "https://clerk.com/docs/guides/ai/mcp/clerk-mcp-server",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant. Your provider’s plan and workspace permissions apply.",
    "logo": "connector-logos/clerk-original.png",
    "checked": "2026-12-05",
    "site": "https://clerk.com",
    "verification": {
      "httpStatus": 405,
      "dynamicRegistrationAdvertised": true
    }
  },
  {
    "id": "sanity",
    "name": "Sanity",
    "category": "Creative",
    "description": "Find and update structured content, inspect schemas, and coordinate content releases.",
    "url": "https://mcp.sanity.io",
    "docs": "https://www.sanity.io/docs/ai/mcp-server",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant. Your provider’s plan and workspace permissions apply.",
    "logo": "connector-logos/sanity-original.png",
    "checked": "2026-12-05",
    "site": "https://sanity.io",
    "verification": {
      "httpStatus": 405,
      "dynamicRegistrationAdvertised": true
    }
  },
  {
    "id": "paypal",
    "name": "PayPal",
    "category": "Sales & finance",
    "description": "Work with supported payment operations and account information through PayPal tools.",
    "url": "https://mcp.paypal.com/mcp",
    "docs": "https://developer.paypal.com/tools/mcp-server/",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant. Your provider’s plan and workspace permissions apply.",
    "logo": "connector-logos/paypal-original.png",
    "checked": "2026-12-05",
    "site": "https://paypal.com",
    "verification": {
      "httpStatus": 401,
      "dynamicRegistrationAdvertised": true
    }
  },
  {
    "id": "ahrefs",
    "name": "Ahrefs",
    "category": "Analytics",
    "description": "Research keywords, understand backlinks, and investigate search traffic opportunities.",
    "url": "https://api.ahrefs.com/mcp/mcp",
    "docs": "https://help.ahrefs.com/en/articles/13913559-getting-started-with-ahrefs-mcp",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant. Your provider’s plan and workspace permissions apply.",
    "logo": "connector-logos/ahrefs-original.png",
    "checked": "2026-12-05",
    "site": "https://ahrefs.com",
    "verification": {
      "httpStatus": 400,
      "dynamicRegistrationAdvertised": true
    }
  },
  {
    "id": "firecrawl",
    "name": "Firecrawl",
    "category": "Research",
    "description": "Search the web, extract clean page content, and collect useful information for research.",
    "url": "https://mcp.firecrawl.dev/v2/mcp-oauth",
    "docs": "https://github.com/firecrawl/firecrawl-docs/blob/main/mcp-server.mdx",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant. Your provider’s plan and workspace permissions apply.",
    "logo": "connector-logos/firecrawl-original.png",
    "checked": "2026-12-05",
    "site": "https://firecrawl.dev",
    "verification": {
      "httpStatus": 405,
      "dynamicRegistrationAdvertised": true
    }
  },
  {
    "id": "exa",
    "name": "Exa",
    "category": "Research",
    "description": "Find relevant sources and gather web context for research and coding questions.",
    "url": "https://mcp.exa.ai/mcp",
    "docs": "https://github.com/exa-labs/exa-mcp-server",
    "auth": "none",
    "note": "Public access is subject to the provider’s rate limits.",
    "logo": "connector-logos/exa-original.png",
    "checked": "2026-12-05",
    "site": "https://exa.ai",
    "verification": {
      "httpStatus": 405,
      "dynamicRegistrationAdvertised": true
    }
  },
  {
    "id": "tavily",
    "name": "Tavily",
    "category": "Research",
    "description": "Search, read, and crawl the web to give your agent up-to-date source material.",
    "url": "https://mcp.tavily.com/mcp/",
    "docs": "https://docs.tavily.com/documentation/mcp",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant. Your provider’s plan and workspace permissions apply.",
    "logo": "connector-logos/tavily-original.png",
    "checked": "2026-12-05",
    "site": "https://tavily.com",
    "verification": {
      "httpStatus": 405,
      "dynamicRegistrationAdvertised": true
    }
  },
  {
    "id": "deepwiki",
    "name": "DeepWiki",
    "category": "Research",
    "description": "Ask questions about public code repositories and explore their documentation.",
    "url": "https://mcp.deepwiki.com/mcp",
    "docs": "https://docs.devin.ai/work-with-devin/deepwiki-mcp",
    "auth": "none",
    "note": "Public access is subject to the provider’s rate limits.",
    "logo": "connector-logos/deepwiki-original.png",
    "checked": "2026-12-05",
    "site": "https://deepwiki.com",
    "verification": {
      "httpStatus": 405,
      "dynamicRegistrationAdvertised": false
    }
  },
  {
    "id": "perplexity",
    "name": "Perplexity",
    "category": "Research",
    "description": "Get web-grounded answers and research through the Perplexity API platform.",
    "url": "https://api.perplexity.ai/mcp",
    "docs": "https://github.com/perplexityai/modelcontextprotocol",
    "auth": "bearer",
    "note": "Paste your Perplexity API key. Requests use your API account’s credits and limits.",
    "logo": "connector-logos/perplexity-original.png",
    "checked": "2026-12-05",
    "site": "https://perplexity.ai",
    "verification": {
      "httpStatus": 401,
      "dynamicRegistrationAdvertised": true
    },
    "credentialLabel": "Perplexity API key"
  },
  {
    "id": "make",
    "name": "Make",
    "category": "Productivity",
    "description": "Run your automation scenarios and work with the resources you authorize in Make.",
    "url": "https://mcp.make.com",
    "docs": "https://developers.make.com/mcp-server/connect-using-oauth",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant. Your provider’s plan and workspace permissions apply.",
    "logo": "connector-logos/make-original.png",
    "checked": "2026-12-05",
    "site": "https://make.com",
    "verification": {
      "httpStatus": 401,
      "dynamicRegistrationAdvertised": true
    }
  },
  {
    "id": "socket",
    "name": "Socket",
    "category": "Developer tools",
    "description": "Check dependency risks and investigate the security of open-source packages.",
    "url": "https://mcp.socket.dev/",
    "docs": "https://docs.socket.dev/docs/remote-socket-mcp",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant. Your provider’s plan and workspace permissions apply.",
    "logo": "connector-logos/socket-original.png",
    "checked": "2026-12-05",
    "site": "https://socket.dev",
    "verification": {
      "httpStatus": 401,
      "dynamicRegistrationAdvertised": true
    }
  },
  {
    "id": "contentful",
    "name": "Contentful",
    "category": "Creative",
    "description": "Manage content, assets, and content models across your authorized spaces.",
    "url": "https://mcp.contentful.com/mcp",
    "docs": "https://www.contentful.com/developers/docs/tools/mcp-server/",
    "auth": "oauth",
    "note": "Sign in with Contentful and choose your spaces. Enable the Contentful MCP app for each space and environment you want to use.",
    "logo": "connector-logos/contentful-original.png",
    "checked": "2026-12-05",
    "site": "https://contentful.com",
    "verification": {
      "httpStatus": 401,
      "dynamicRegistrationAdvertised": true
    },
    "regions": [
      [
        "us",
        "Global",
        "https://mcp.contentful.com/mcp"
      ],
      [
        "eu",
        "Europe",
        "https://mcp.eu.contentful.com/mcp"
      ]
    ]
  },
  {
    "id": "wordpress",
    "name": "WordPress.com",
    "category": "Creative",
    "description": "Work with your WordPress.com sites and content through one account connection.",
    "url": "https://public-api.wordpress.com/wpcom/v2/mcp/v1",
    "docs": "https://developer.wordpress.com/docs/mcp/",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant. Your provider’s plan and workspace permissions apply.",
    "logo": "connector-logos/wordpress-original.png",
    "checked": "2026-12-05",
    "site": "https://wordpress.com",
    "verification": {
      "httpStatus": 401,
      "dynamicRegistrationAdvertised": true
    }
  },
  {
    "id": "brevo",
    "name": "Brevo",
    "category": "Sales & finance",
    "description": "Manage contacts, email campaigns, CRM deals, and campaign performance.",
    "url": "https://mcp.brevo.com/v1/brevo/mcp",
    "docs": "https://help.brevo.com/hc/en-us/articles/27978590646802-What-is-Model-Context-Protocol-MCP",
    "auth": "bearer",
    "note": "Paste a Brevo MCP token, not a token URL. Launcher sends it securely in the Authorization header.",
    "logo": "connector-logos/brevo-original.png",
    "checked": "2026-12-05",
    "site": "https://brevo.com",
    "verification": {
      "httpStatus": 401,
      "dynamicRegistrationAdvertised": true
    },
    "credentialLabel": "Brevo MCP token"
  },
  {
    "id": "dovetail",
    "name": "Dovetail",
    "category": "Research",
    "description": "Search customer interviews and research findings in your Dovetail workspace.",
    "url": "https://dovetail.com/api/mcp",
    "docs": "https://developers.dovetail.com/docs/mcp",
    "auth": "bearer",
    "note": "Paste your Dovetail API token. Your workspace must allow third-party access.",
    "logo": "connector-logos/dovetail-original.png",
    "checked": "2026-12-05",
    "site": "https://dovetail.com",
    "verification": {
      "httpStatus": 405,
      "dynamicRegistrationAdvertised": false
    },
    "credentialLabel": "Dovetail API token"
  },
  {
    "id": "read",
    "name": "Read AI",
    "category": "Productivity",
    "description": "Find meetings, read transcripts, and follow up using your meeting reports and insights.",
    "url": "https://api.read.ai/mcp",
    "docs": "https://support.read.ai/hc/en-us/articles/49381158409491-MCP-Server",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant. Your provider’s plan and workspace permissions apply.",
    "logo": "connector-logos/read-original.png",
    "checked": "2026-12-05",
    "site": "https://read.ai",
    "verification": {
      "httpStatus": 405,
      "dynamicRegistrationAdvertised": true
    },
    "regions": [
      [
        "us",
        "United States",
        "https://api.read.ai/mcp"
      ],
      [
        "eu",
        "Europe",
        "https://prod-eu-api.read.ai/mcp"
      ]
    ]
  },
  {
    "id": "spline",
    "name": "Spline",
    "category": "Creative",
    "description": "Build and edit 3D scenes in a real Spline file through your agent.",
    "url": "https://mcp.spline.design/mcp",
    "docs": "https://spline.design/mcp",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant. Your provider’s plan and workspace permissions apply.",
    "logo": "connector-logos/spline-original.png",
    "checked": "2026-12-05",
    "site": "https://spline.design",
    "verification": {
      "httpStatus": 405,
      "dynamicRegistrationAdvertised": true
    }
  },
  {
    "id": "semrush",
    "name": "Semrush",
    "category": "Analytics",
    "description": "Explore SEO data, research competitors, and find opportunities to grow search visibility.",
    "url": "https://mcp.semrush.com/v2/mcp",
    "docs": "https://developer.semrush.com/api/v4/introduction/semrush-mcp/",
    "auth": "oauth",
    "note": "Sign in with your account and choose the access to grant. Your provider’s plan and workspace permissions apply.",
    "logo": "connector-logos/semrush-original.png",
    "checked": "2026-12-05",
    "site": "https://semrush.com",
    "verification": {
      "httpStatus": 401,
      "dynamicRegistrationAdvertised": true
    }
  },
  {
    "id": "jina",
    "name": "Jina AI",
    "category": "Research",
    "description": "Read web pages and use search and content tools for your agent’s research.",
    "url": "https://mcp.jina.ai/v1",
    "docs": "https://jina.ai/en-US/reader/",
    "auth": "bearer",
    "note": "Paste a Jina API key to use the service’s authenticated tools and account limits.",
    "logo": "connector-logos/jina-original.png",
    "checked": "2026-12-05",
    "site": "https://jina.ai",
    "verification": {
      "httpStatus": 200,
      "dynamicRegistrationAdvertised": false
    },
    "credentialLabel": "Jina API key"
  },
  {
    "id": "slack",
    "name": "Slack",
    "category": "Productivity",
    "description": "Search conversations and use Slack workspace tools with your existing permissions.",
    "url": "https://mcp.slack.com/mcp",
    "docs": "https://docs.slack.dev/ai/slack-mcp-server/",
    "auth": "setup",
    "note": "Slack requires a registered internal or published Slack app for MCP access. PowerBrix client setup is required before account sign-in can be enabled.",
    "logo": "connector-logos/slack-original.png",
    "checked": "2026-12-05",
    "site": "https://slack.com",
    "verification": {
      "httpStatus": 401,
      "dynamicRegistrationAdvertised": false
    }
  }
];if(typeof module!=="undefined"&&module.exports)module.exports=presets;else root.McpPresets=presets;})(typeof window!=="undefined"?window:globalThis);
