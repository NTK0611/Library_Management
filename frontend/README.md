# Library Management frontend

React, TypeScript and Vite client for the Library Management API.

## Setup

Use Node.js and pnpm, then install dependencies:

```sh
pnpm install
```

Set `VITE_API_URL` in a local `.env.local` file to the backend API base URL, including its API prefix. For example:

```env
VITE_API_URL=http://localhost:3000/api/v1
```

## Development and checks

```sh
pnpm dev
pnpm lint
pnpm build
```

The Vite development server proxies `/uploads` to the origin configured by `VITE_API_URL`. Production builds request uploaded assets from the configured backend origin.
