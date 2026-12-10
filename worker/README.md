# Contact-form proxy

Keeps the Telegram bot token on the server. The public site never sees it.

## Deploy (Cloudflare Workers, free tier)

1. Create a bot token in `@BotFather` and keep it only as a Worker secret (step 2). Never commit
   a token; if one is ever exposed, revoke it with `/revoke` and issue a new one.
2. From this folder:

   ```bash
   npx wrangler login
   npx wrangler secret put BOT_TOKEN
   npx wrangler secret put CHAT_ID
   npx wrangler deploy
   ```

3. Put the deployed URL in `CONTACT_ENDPOINT` in `assets/js/app.js`.

Until `CONTACT_ENDPOINT` is set, the form opens the visitor's email client instead.

The origin check stops other websites from using the form from a browser. It is
not authentication; if spam appears, add a Cloudflare rate-limiting rule.

## Test

```bash
node --test tests/*.test.mjs
```
