# weekly-review

The Edge Function behind the optional weekly review. A signed-in person who turned on **Weekly review** in Training settings gets at most three small proposals for their usual session. The app calls it at most once a week. The function allows one successful review per person every six days and returns the last result to a second call.

What it reads: that person's rows in `public.docs`, as them, under row level security. What it sends to OpenRouter: a summary of the last 28 days (dates, routine, equipment, time limit, sets, readings and the check-in), their stated goal, aches and days, the usual session, saved routines, checks and the change log, capped at 24,000 characters. No email, name or user id. Every proposal is checked in `../_shared/review.js` before it is returned or stored in `public.reviews`.

## Secrets

Set these in the dashboard under **Edge Functions → Secrets**. Never put a key in this repository.

- `OPENROUTER_API_KEY`: an OpenRouter API key.
- `OPENROUTER_MODEL`: optional. Defaults to `anthropic/claude-sonnet-5.5`. The model must support structured outputs.

`SUPABASE_URL` and the project's API keys are provided to Edge Functions by Supabase.

## Deploy

1. Apply the migration `supabase/migrations/20261215120000_reviews.sql` (with `supabase db push`, after `public.docs` exists).
2. Set the secrets above.
3. Deploy with `supabase functions deploy weekly-review`. `verify_jwt` stays on in `supabase/config.jsonc`, so only a signed-in person's token reaches it.

Run the checks with `node --test tests/`.
