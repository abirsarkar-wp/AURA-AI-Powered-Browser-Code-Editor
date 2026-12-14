# Troubleshooting

| Symptom | Likely cause | Safe resolution |
| --- | --- | --- |
| Sign-in fails or loops | OAuth callback/secret mismatch | Confirm `AUTH_*` values and provider callback URL; restart the dev server. |
| Prisma cannot connect | Invalid or unreachable `DATABASE_URL` | Check Atlas network access, database user, and connection string without publishing it. |
| Template request fails | `lib/starters.json` missing or stale | Run `npm run starters` and commit the result. |
| Preview never becomes ready | Browser isolation, unsupported browser, install failure, or template server issue | Use a supported browser, inspect the embedded terminal, and confirm COOP/COEP headers are preserved. |
| AI returns an error | `AI_API_KEY` missing/invalid, or `AI_MODEL` not offered by the provider | Check the Worker's variables and the provider's model list. |
| Completion says unavailable | AI request failed | Check the Worker logs (`wrangler tail`); this fallback is intentional. |
| `npm run lint` fails immediately | Root script uses legacy `next lint` | Run the configured command to confirm; update the script deliberately if maintaining the project. |
