# Private beta release gate

The beta is a browser-local, front-facing **tops preview** and rules-based outfit
planner. It is not generative garment replacement and does not measure physical
fit. Ask ThreadIQ's style plans still require the Express API, PostgreSQL and
the private Python service. No provider account or paid inference is needed
for those two beta flows.

1. Run Node.js 24 and Python 3.12. Install the JavaScript locks with `npm ci` in
   each app, run the backend Prisma migrations using `npm run prisma:deploy`,
   build both Node apps, and start their production scripts. Do not seed demo
   or administrator credentials from the example file on shared infrastructure.
2. Serve the frontend over HTTPS. Set `NEXT_PUBLIC_API_URL` to the hosted API
   including `/api/v1` before building. Use the same site for the frontend and
   API (same origin or HTTPS sibling subdomains on an owned domain) so refresh
   cookies can use SameSite=Lax. In the backend, set `NODE_ENV=production`,
   `CORS_ORIGINS` to the exact HTTPS frontend origin, and set distinct random
   JWT secrets. Leave proxy trust off unless direct access is blocked and the
   proxy path is known.
3. Keep the Python service on a private network, with a random
   `AI_SERVICE_API_KEY` also supplied to Express as `AI_API_KEY`. For a
   no-inference beta set the Python service to `AI_PROVIDER=ollama` with a
   private/loopback `AI_BASE_URL`, no external provider keys, and
   `TRY_ON_PROVIDER=fake`. The style-plans route is rules-based and does not
   call the model. Do not advertise separate generative stylist routes as
   working in this configuration.
4. Leave `TRY_ON_ENABLED=false`, `GARMENT_URL_IMPORT_ENABLED=false`,
   `DECART_TRIAL_ENABLED=false`, and the Decart budget at zero. Upload a
   synthetic garment for testing; do not send tester camera footage or
   photos to an inference provider. The on-device pose tracker downloads
   pinned runtime/model files from the CDN; allow those asset requests.
5. Before inviting anyone, use a disposable test account on private staging:
   register, sign in, reload to confirm session refresh, generate actual
   rule-based outfit plans, then open an uploaded top in Live Try-On. Repeat
   in a desktop browser and on a real phone. Test permission denied,
   camera start/stop, navigating away, and switching apps. Verify camera
   release and confirm no camera frames leave the device in the local preview.
   Check that disabled controls are hidden and API calls cannot start providers.
6. Use both a fresh browser profile and a previously installed ThreadIQ profile.
   Verify the service worker replaces its older cache, preserves unrelated caches,
   and never caches navigation or API/asset responses containing private user
   information. Offline mode is intentionally limited to public install assets.
7. Before general distribution, publish accurate privacy information on camera
   and photo processing, any uploaded or stored images, retention, third-party
   services and how users can delete their data. Validate deletion with a
   disposable account; do not assume the local preview means all other features
   are local.

`GET /health` is only a process check. It is not evidence that PostgreSQL,
the style planner or the camera workflow is working. Keep the beta private
until the complete checklist passes.
