# Mock Airtable

A tiny in-memory stand-in for the Airtable REST API with invented data, used to run the admin and take the screenshots in `docs/screens/` without any real base.

```bash
node --experimental-strip-types gestionale/mock-airtable/server.mjs        # port 4010
cd gestionale/admin
AIRTABLE_API_URL=http://localhost:4010/v0 AIRTABLE_TOKEN=x AIRTABLE_BASE_ID=appXXXXXXXXXXXXXX ADMIN_PASSWORD=demo npx next dev -p 3011
```

It supports list, get, create (single or batch), patch and delete. It ignores filters and field lists and returns every field, which is enough for the screens; data resets when it restarts. `AIRTABLE_API_URL` is the only change made to the admin code for this.
