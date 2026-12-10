# Pluck storefront and hook preview

Built as an open-source example for a Pluck Taskmarket bounty.

Run a storefront technology check and compare up to two short video openings using [Pluck](https://plucklive.com) and its [agent API](https://plucklive.com/agents). The script runs on Node.js 22 or newer with no dependencies. It only calls Pluck’s free preview routes and stops if either endpoint requests payment or reaches its quota.

```sh
node audit.mjs --store "https://www.allbirds.com/" --product "Running shoes" --hook "Could these shoes fit an entire day of walking?" --hook "From sidewalk to coffee stop, here is how these walk."
```

The December 10, 2026 run returned three lines.

```jsonl
{"date":"2026-12-10","check":"store","url":"https://www.allbirds.com/","platform":"Shopify","detectedPayments":["Apple Pay"],"hasLiveShoppingWidget":false}
{"date":"2026-12-10","check":"hook","text":"Could these shoes fit an entire day of walking?","score":1.03,"maxScore":3,"verdict":"average","engine":"gemini-decision-1"}
{"date":"2026-12-10","check":"hook","text":"From sidewalk to coffee stop, here is how these walk.","score":0.83,"maxScore":3,"verdict":"average","engine":"gemini-decision-1"}
```

The [recorded JSON](samples/live-2026-12-10.json) includes the exact requests, timestamp, and full preview responses. Pass `--save path.json` to preserve a new run. The text outputs use only detected storefront signals. Check them against your production configuration. Both openings received the same verdict despite different numeric scores; use the model output to choose what to test with your own audience. The demo uses three of the five daily free previews described by Pluck on the date of the run.

## MCP integration

To add the official Pluck server to Claude Code, run the command in the project where you would use it.

```sh
claude mcp add --transport http pluck https://plucklive.com/api/mcp
```

The standalone script can run without an MCP client. Pluck documents the paid production endpoints separately under the [agent API](https://plucklive.com/agents). To inspect the payment challenge for the hook scorer without authenticating or paying, send a plain HTTP request and inspect its headers.

```sh
curl -i "https://plucklive.com/api/x402/score-hook?hook=Could+these+shoes+fit+an+entire+day+of+walking%3F&product=Running+shoes"
```

## Tests

```sh
node --test
```

Tests cover correct preview requests, public URL validation, payment and quota responses, and the response size limit. They run without a network connection.
