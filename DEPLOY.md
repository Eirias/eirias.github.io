# Deploy: sebastianvolling.com (Portfolio)

## Befehl

```
npm ci
bash scripts/verify.sh
npx wrangler deploy
```

`bash scripts/verify.sh` runs `npm run build`, which copies the site files into `dist/`. `wrangler.jsonc` serves only `dist/`.

## Ziel

Cloudflare Worker with static assets, Worker name `sebastianvolling-portfolio` (`wrangler.jsonc`), assets directory `./dist`. Custom domains `sebastianvolling.com` and `www.sebastianvolling.com` (managed by wrangler on deploy). Account: only the owner knows it, release uses the account its wrangler login holds.

## Live-URL

- https://sebastianvolling.com/
- https://www.sebastianvolling.com/

## Prüfung

```
curl -sI https://sebastianvolling.com/ | head -1
curl -s https://sebastianvolling.com/ | grep -c "assets/fonts/SourceSerif4-latin-wght.woff2"
curl -sI https://sebastianvolling.com/assets/fonts/SourceSerif4-latin-wght.woff2 | head -1
```

Expected: `HTTP/2 200`, the grep count is `1` (the new commit is live, the old page loaded Google Fonts), the font answers `200`. With `playwright-cli`: the page shows the headline "Build it end to end and ship it to the Store" and the network list has no request to `fonts.googleapis.com`.

## Rollback

`npx wrangler rollback` (restores the previous Worker version), or check out the previous commit, run `npm ci`, `bash scripts/verify.sh` and `npx wrangler deploy` again.
