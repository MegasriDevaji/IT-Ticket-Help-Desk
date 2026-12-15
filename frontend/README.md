# IT Support Desk Frontend

A responsive React/Vite frontend for the IT support ticketing system.

## Deploying to Render

The repository root contains a `render.yaml` Blueprint for this static site. It builds `frontend` and configures the SPA rewrite and backend API URL.

1. Push the `TicketSystem` repository to GitHub.
2. In Render, choose **New → Blueprint** and connect the repository containing `render.yaml`.
3. Review the detected `it-support-desk-frontend` static site and click **Apply**.
4. After the deploy completes, open the generated `onrender.com` site URL.
5. Add that frontend URL to the backend's CORS allowlist, then redeploy the backend if needed.

The Blueprint sets `VITE_API_URL` to `https://it-ticket-system-api.onrender.com/api`. If the backend URL changes, update the value in `render.yaml` and sync/redeploy the Blueprint.

## Deploying to Vercel

1. Import the repository into Vercel and set **Root Directory** to `frontend`.
2. Use the Vite defaults: build command `npm run build`, output directory `dist`.
3. Add `VITE_API_URL` in the Vercel project's environment variables. Set it to the deployed Express API base URL, including `/api` (for example, `https://your-api.example.com/api`).
4. Deploy/redeploy after setting the environment variable.
5. Configure the backend's CORS allowlist to include the Vercel deployment URL.

`VITE_API_URL` is embedded during the frontend build. The production app intentionally does not fall back to localhost; if the variable is missing, API requests show a configuration error. The backend must be deployed and reachable for login and ticket operations to work.

## Local development

Requires Node.js 20.19 or newer.

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Set `VITE_API_URL=http://localhost:5000/api` in `.env` when the backend is running locally. Open the URL printed by Vite, normally `http://localhost:5173`.

## Production build

```powershell
npm run build
npm run preview
```

Vercel's SPA rewrite is configured in `vercel.json`, so direct visits and refreshes on `/login`, `/user`, `/technician`, and `/manager` load the React app.
