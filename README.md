# shadcn/ui monorepo template

## Run the course flow locally

Follow the [backend setup](../BE/README.md) and run the FastAPI server and worker in separate terminals. For a local walkthrough, configure `BREAKTHINGS_DEV_USER_ID` in `BE/.env` with `SUPABASE_URL` empty.

From the frontend directory, run `npm run dev --workspace web` and open `http://localhost:3000`. The browser calls `http://127.0.0.1:8000` by default. To point it at a different backend, set `NEXT_PUBLIC_BREAKTHINGS_API_URL` in `apps/web/.env.local` and restart Next.js. Include the frontend origin in the backend's `WEB_ORIGINS` if it differs from the default.

Enter a learning goal, complete the setup questions, and choose **Generate my path**. Follow the prompts in **My paths** as the worker prepares the skill check, outline, and lessons.

This is a Next.js monorepo template with shadcn/ui.

## Adding components

To add components to your app, run the following command at the root of your `web` app:

```bash
pnpm dlx shadcn@latest add button -c apps/web
```

This will place the ui components in the `packages/ui/src/components` directory.

## Using components

To use the components in your app, import them from the `ui` package.

```tsx
import { Button } from "@workspace/ui/components/button";
```
