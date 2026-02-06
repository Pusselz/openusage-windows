(function () {
    const IS_WINDOWS = (typeof __openusage_ctx !== 'undefined' && __openusage_ctx.app && __openusage_ctx.app.platform === 'windows');

    const GEMINI_HOME = IS_WINDOWS ? "~/answer/.gemini" : "~/.gemini";
    // Note: On Windows with the current host expansion, "~/" maps to USERPROFILE.

    const ANTIGRAVITY_BASE = "~/.gemini/antigravity";
    const CONVERSATIONS_DIR = ANTIGRAVITY_BASE + "/conversations";
    const BRAIN_DIR = ANTIGRAVITY_BASE + "/brain";
    const RECORDINGS_DIR = ANTIGRAVITY_BASE + "/browser_recordings";
    const ANNOTATIONS_DIR = ANTIGRAVITY_BASE + "/annotations";

    const OAUTH_CREDS_PATH = "~/.gemini/oauth_creds.json";

    function countItems(ctx, path) {
        try {
            if (!ctx.host.fs.exists(path)) return 0;
            const items = ctx.host.fs.list(path);
            // Filter out .DS_Store or similar if needed, but raw count is fine for now
            return items ? items.length : 0;
        } catch (e) {
            // ctx.host.log.warn("Failed to list " + path + ": " + e);
            return 0;
        }
    }

    function probe(ctx) {
        const lines = [];

        // 1. Auth Check
        let isAuthenticated = false;
        let authExpiry = null;

        if (ctx.host.fs.exists(OAUTH_CREDS_PATH)) {
            try {
                const credsText = ctx.host.fs.readText(OAUTH_CREDS_PATH);
                const creds = ctx.util.tryParseJson(credsText);
                if (creds && creds.access_token) {
                    isAuthenticated = true;
                    if (creds.expiry_date) {
                        authExpiry = new Date(creds.expiry_date);
                    }
                }
            } catch (e) {
                ctx.host.log.warn("Failed to read oauth_creds: " + e);
            }
        }

        if (!isAuthenticated) {
            throw "Not authenticated. Run Antigravity CLI to login.";
        }

        // 2. Metrics
        const sessionCount = countItems(ctx, CONVERSATIONS_DIR);
        const brainCount = countItems(ctx, BRAIN_DIR);
        const recordingCount = countItems(ctx, RECORDINGS_DIR);
        const taskCount = countItems(ctx, ANNOTATIONS_DIR);

        // 3. Display
        // Status Badge
        let subtitle = "Ready";
        if (authExpiry) {
            const now = new Date();
            const diffMs = authExpiry.getTime() - now.getTime();
            if (diffMs < 0) {
                lines.push(ctx.line.badge({ label: "Auth", text: "Expired", color: "red" }));
                subtitle = "Token expired";
            }
        }

        // Sessions Bar
        // We don't have a "max" for sessions, so maybe just listing them as text or badge?
        // Let's use text lines for counts.

        lines.push(ctx.line.text({
            label: "Sessions",
            value: String(sessionCount),
            subtitle: taskCount > 0 ? `${taskCount} tasks` : null
        }));

        if (brainCount > 0) {
            lines.push(ctx.line.text({
                label: "Brain Artifacts",
                value: String(brainCount)
            }));
        }

        if (recordingCount > 0) {
            lines.push(ctx.line.text({
                label: "Recordings",
                value: String(recordingCount)
            }));
        }

        // Add "Open Dashboard" hint via subtitle on the main plan
        return {
            plan: "Antigravity",
            lines: lines
        };
    }

    globalThis.__openusage_plugin = { id: "antigravity", probe }
})()
