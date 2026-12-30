## Deployment

The app deploys to Render's free plan as one web service. FastAPI serves both the built frontend and the API. Migrations run when the service starts, and the app is available at its `onrender.com` address.

A `render.yaml` describes the service. Supabase settings are entered in Render and are not written in that file. The required settings are `DATABASE_URL`, `SUPABASE_URL`, and `SUPABASE_PUBLISHABLE_KEY`, configured for local development in the local .env file and for deployment in Render.

Local startup loads database and Supabase settings from the repository-root environment file. PostgreSQL connections use the pure-Python pg8000 driver, including translation of common `sslmode` URL parameters.

Using Accountable requires an internet connection to reach Supabase. Automated tests continue to run without internet access and do not contact Supabase.
