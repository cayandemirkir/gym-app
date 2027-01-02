# Strava server

`strava-worker.js` is a small Cloudflare Worker between the app and Strava. It is not loaded by the app; it is pasted into Cloudflare once.

- Why: Strava's sign-in needs a secret key, and this repo is public. The key is only in Cloudflare, as the secrets `STRAVA_ID` and `STRAVA_SECRET`. **Never put them, a sign-in text or a real activity in this repo.**
- It stores nothing. The sign-in (`strava` in the phone's `kv` store) stays on the phone.
- It only reads: the list of activities, one activity, its height line.
- `API_BASE` (optional, plain text) overrides the address of Strava's API. By itself it changes to the new address in May 2027, before the old one stops on 1 June 2027.

Set up: create a Strava API app (strava.com/settings/api, needs a Strava subscription) with the Worker's address, without `https://`, as Authorization Callback Domain. Then open the Worker's address on the phone, sign in, copy the text and paste it in the app: Activities → + Add → Strava.

The Worker only changes when its new code is pasted into Cloudflare again. Pushing here is not enough.
