# Drive UI

A Google Drive-style web client for uploading, organising and searching files. Built with React 19, Vite 8, Tailwind CSS 4 and Zustand, it talks to a Spring Boot microservices backend through an API gateway.

> This repository contains the **frontend only**. The six backend services must be running for the app to work. This is a learning project and is not affiliated with Google.

## Features

- **Authentication:** register, log in, log out, and session restore on page reload
- **File upload:** any file type (text, image, video, audio and more), up to 100 MB each
- **File download and delete**
- **Folders:** create nested folders, upload files inside them, rename, delete and navigate with breadcrumbs
- **Search:** find files and folders, with partial results if one source is unavailable
- **Admin view:** shows the owner ID of each item for users with the `ADMIN` role
- **Responsive UI:** sidebar layout on large screens, compact header on small ones

## Tech Stack

| Area | Technology |
| --- | --- |
| UI | React 19 |
| Build tool | Vite 8 |
| Styling | Tailwind CSS 4 |
| State | Zustand 5 |
| HTTP | Fetch API |
| Linting | ESLint 10 |

## Architecture

```mermaid
flowchart LR
    B[React app] --> V[Vite dev proxy :5173]
    V --> G[API Gateway :8080]
    G --> A[Auth Service]
    G --> F[File Service]
    G --> D[Folder Service]
    G --> S[Search Service]
    E[Eureka Server] -.service discovery.- G
    E -.- A
    E -.- F
    E -.- D
    E -.- S
```

| Service | Responsibility |
| --- | --- |
| API Gateway | Single entry point; routes requests and verifies tokens |
| Eureka Server | Service registry and discovery |
| Auth Service | Registration, login, logout and token refresh |
| File Service | File upload, listing, download and delete |
| Folder Service | Folder creation, listing, rename and delete |
| Search Service | Search across files and folders |

In development the browser talks only to Vite, which forwards API calls to the gateway. This avoids CORS setup and keeps the refresh cookie same-site.

### Authentication flow

1. Login returns an **access token**, which is kept in memory only (never in `localStorage`).
2. The **refresh token** is stored in an `httpOnly` cookie set by the auth service.
3. On page load, the app calls the refresh endpoint to restore the session.
4. On a `401`, the client refreshes once and retries the request once.
5. Concurrent refresh calls in a tab share one in-flight request, because refresh tokens are rotated.

The client reads `sub` (email) and `role` from the JWT for display only. Verification and authorisation happen on the server.

## Getting Started

### Prerequisites

- Node.js 20.19+, 22.13+ or 24+
- npm
- Backend running, with the API gateway at `http://localhost:8080`

Start the backend in this order: Eureka Server, then the Auth, File, Folder and Search services, then the API Gateway.

### Installation

```bash
git clone https://github.com/TechFourgeBuild/google-drive-frontend.git
cd google-drive-frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Configuration

| Setting | Where | Default | Purpose |
| --- | --- | --- | --- |
| `VITE_API_URL` | `.env` | empty (same origin) | Gateway URL for a deployed frontend |
| `gateway` | `vite.config.js` | `http://localhost:8080` | Target of the dev proxy |
| `MAX_UPLOAD_MB` | `src/Drive.jsx` | `100` | Client-side upload limit; keep it in sync with the file service |

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |

## Project Structure

```text
├── public/
├── src/
│   ├── api.js        # Fetch wrapper, auth calls, token refresh, download
│   ├── App.jsx       # Session restore and Auth/Drive switch
│   ├── Auth.jsx      # Login and registration screen
│   ├── Drive.jsx     # Folders, files, upload and search
│   ├── store.js      # Zustand auth store and JWT claims
│   ├── index.css     # Tailwind entry point
│   └── main.jsx      # React entry point
├── index.html
└── vite.config.js
```

## API Endpoints Used

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Create an account (`name`, `email`, `password`) |
| `POST` | `/api/v1/auth/login` | Log in; returns `accessToken` |
| `POST` | `/api/v1/auth/refresh-token` | Get a new access token using the cookie |
| `POST` | `/api/v1/auth/logout` | End the session |
| `GET` | `/folders?parentId={id}` | List folders |
| `POST` | `/folders` | Create a folder (`name`, `parentId`) |
| `PUT` | `/folders/{id}` | Rename a folder |
| `DELETE` | `/folders/{id}` | Delete a folder |
| `GET` | `/files?folderId={id}` | List files |
| `POST` | `/files` | Upload a file (multipart: `file`, `folderId`) |
| `GET` | `/files/{id}/download` | Download a file |
| `DELETE` | `/files/{id}` | Delete a file |
| `GET` | `/search?q={term}` | Search files and folders |

The `parentId` and `folderId` values are omitted at the root level.

## Deployment

Run `npm run build` and serve `dist/` from any static host. You then have two options:

- **Same origin (recommended):** use a reverse proxy to route `/api`, `/files`, `/folders` and `/search` to the gateway.
- **Separate origin:** set `VITE_API_URL` before building, and allow your frontend origin with credentials in the gateway's CORS settings. If the two are on different sites, the refresh cookie also needs `SameSite=None; Secure`.

## Roadmap

- [ ] Ignore stale responses when switching folders quickly
- [ ] Upload progress indicator
- [ ] Automated tests

## Author

[@TechFourgeBuild](https://github.com/TechFourgeBuild)
