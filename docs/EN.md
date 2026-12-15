# Support AI™ Code

A terminal-only community coding agent. Bring your own model, choose files and review each proposed change. Accepted drafts go into a new temporary directory. Your original files stay intact.

## Quick start

Use Node.js 22.14 or newer. The demo uses fixed tool responses and works offline after setup.

```sh
git clone https://github.com/AbdulsamedKuzan/support-ai-code.git
cd support-ai-code
npm ci --ignore-scripts
node src/cli.js --demo
npm test
```

With a local Ollama server and an instruction model installed, run

```sh
node src/cli.js --models
node src/cli.js review "Why is zero quantity charged as one?" examples/cart.js
node src/cli.js tests "Write tests for Turkish letter casing" examples/labels.js
npm start
```

The terminal interface is Turkish. The model is asked to answer in your language. Type `e` or `y` to approve. Enter declines. With `npm link --ignore-scripts` you can run `sac-community` from your own project.

Use `/add file`, `/files`, `/agent build`, `/agent explain`, `/model`, `/diff`, `/clear` and `/quit`. Copy accepted drafts from the printed location before temporary files are cleaned. Review generated code and tests yourself. The agent cannot execute commands.

For an OpenAI-compatible local service, set `SAC_PROVIDER=compatible` and `SAC_BASE_URL=http://127.0.0.1:1234/v1`. Use `SAC_MODELS` for a comma-separated model allowlist and `SAC_API_KEY` only if needed. Remote HTTPS requires `SAC_ALLOW_REMOTE=1` and confirmation. Selected project content may be sent to your provider.

See [contributing](../CONTRIBUTING.md), [security](../SECURITY.md) and [Apache 2.0](../LICENSE). The desktop, web and hosted products are separate.
