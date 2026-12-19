# Connect a local agent

Use Node.js 20 or later. Run one installation sequence in a terminal.

**Extracted ZIP** inside the folder containing `package.json` and `package-lock.json`

```sh
npm ci
node src/cli.js config vibe
npm run demo
```

For this installation, either use `src/cli.js` directly in place of `"$cli"` or set the variable once as shown in [Source checkout](#source-checkout) or [PowerShell](#powershell). Use one installation method only. The first install downloads dependencies. The workshop and exported HTML games can be opened locally without the server.

On Windows, poster and GIF capture requests WebGL2. The playable HTML also prefers WebGL2 on Windows when available. Other platforms keep automatic selection. For troubleshooting, use `?webgl=1#3d` to request WebGL2 or `?webgpu=1#3d` to let the renderer try WebGPU first.

**Local npm archive** in a new folder containing the supplied package

```sh
npm init -y
npm install ./chonk-mcp-2.2.0.tgz
cli=node_modules/chonk-mcp/src/cli.js
```

## Source checkout

Run these commands beside the repository lockfile in a POSIX shell. On Windows, run `npm ci` there and continue with [PowerShell](#powershell).

```sh
npm ci
cli=src/cli.js
```

Keep using that terminal. Use an absolute path for `cli` if you change folders. The commands below print configuration unless piped to a client. Merge entries and preserve other servers. Recreate the snippet after moving the installation or changing the Node executable.

## PowerShell

Use the installation commands above, skipping lines that start with `cli=`. For a ZIP or checkout, run

```powershell
$cli = "src/cli.js"
node "$cli" config vibe
```

For the npm archive set `$cli = "node_modules/chonk-mcp/src/cli.js"` instead. Keep the same PowerShell window open. The `node "$cli" config` commands below work with this variable. For Claude Code, run the registration command once, then use these two lines in place of `MCP_TOOL_TIMEOUT=900000 claude`.

```powershell
$env:MCP_TOOL_TIMEOUT = "900000"
claude
```

## Claude Code

Run this in the intended project. It writes the project’s `.mcp.json`. Review the generated absolute paths before sharing the project.

```sh
node "$cli" config claude-add | claude mcp add-json --scope project chonk -
MCP_TOOL_TIMEOUT=900000 claude
```

Approve the local server. To set the client timeout persistently, merge the output of `node "$cli" config claude-settings` into `.claude/settings.local.json` in the project. It is measured in milliseconds. As an alternative to registration, `node "$cli" config claude-code` prints the full MCP JSON for `--mcp-config`. Use one method only.

## Claude Desktop on macOS

Run `node "$cli" config desktop`. Merge the chonk entry under `mcpServers` in `~/Library/Application Support/Claude/claude_desktop_config.json`. Open the file through Settings, Developer, Edit Config. Quit the application completely and reopen it.

The generated server environment sets a 900-second export deadline. Desktop controls its own waiting time separately. On managed installations supporting the policy, `node "$cli" config desktop-policy` prints the administrator setting `mcpToolTimeoutSec` in seconds. Keep that setting out of the personal server JSON. On a personal installation, use HTML-only export if the client ends a long operation.

## Codex

Merge `node "$cli" config codex` into `~/.codex/config.toml`. Restart Codex and verify the command, stdio transport and 900-second tool timeout with `codex mcp get chonk`.

## Vibe

Merge `node "$cli" config vibe` into `~/.vibe/config.toml`. Relaunch Vibe. Check for the six chonk tools. The array entry sets a 55-second startup deadline and a 900-second tool timeout.

## Output and recovery

The studio profile exposes six tools over stdio. Keep the process alive while editing. For an export without a browser or FFmpeg, pass `htmlOnly:true`. Add `workshop:true` for the local editor. Save creation.json to resume after restarting a client.

For a full export use Chrome or run `npx playwright install chromium` from the installation directory. Install FFmpeg separately. Set `CHONK_FFMPEG` in the server environment to the executable’s absolute path if the client cannot find it. WebGL2 or WebGPU is needed for the poster and animated GIF. Clients that supply a progress token receive progress updates. On failure check `errors` and `paths` before retrying. Each export has a new folder.

Use `--out ./my-games` on a configuration command to change the output location. Bare server launches use `sorties` by default, falling back to the home folder under `Chonk Studio` if the working directory is read-only. The client may send prompts to its configured provider. The game and workshop run offline.
