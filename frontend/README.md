# AktiboLMS Frontend

For the complete local setup, including starting the backend, configuring the
API URL, registering and signing in, see the repository's
[full local setup guide](../SETUP.md).

## Frontend commands

Run these commands from the `frontend/` directory:

```powershell
npm.cmd ci
npm.cmd run dev
```

The development server normally runs at `http://localhost:5173`. To validate
the frontend:

```powershell
npm.cmd run lint
npm.cmd run build
```

The API base URL is `http://localhost:8080` by default. To override it locally,
set `VITE_API_BASE_URL` in an untracked `.env.local` file. See `.env.example`
for the provided default.
