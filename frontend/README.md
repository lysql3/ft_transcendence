# Frontend

The React application uses Vite, Tailwind CSS, and Monaco Editor. It includes solo coding challenges, accounts and profiles, a leaderboard, friends, and chat. The Arena for rooms of 2–8 players is in progress.

## Run locally

From the repository root, run `make dev-mock` and open `http://localhost:5173` with the default settings. For a frontend-only development process, start the backend separately and run these commands from `frontend/` using Node.js 24.

```sh
npm ci
npm run dev
```

Vite proxies `/api` and `/socket.io` to `http://localhost:3000` by default. Set `BACKEND_URL` when the backend uses a different address. In production, the Nginx gateway serves the built frontend and proxies requests to the backend.

## Run the frontend checks

```sh
npm run lint
npm run build
```

The build runs TypeScript checks and bundles the frontend with Vite.

## Resources

- [Project setup and production gateway](../README.md)
- [Routes and auth guards](src/features/routes/AppRoutes.tsx)
- [Shared UI components](src/components/ui) and [theme styles](src/index.css)
- [Release tracker](../TEST.md)
