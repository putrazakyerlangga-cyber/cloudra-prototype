# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
npx sv@1.7.1 create --template minimal --types ts --install npm .
```

## Adding features

Add features to your project with `sv add`:

```sh
npx sv add
```

For example, to add Tailwind CSS:

```sh
npx sv add tailwindcss
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Cloudra account flow

Run with Node.js 24 or newer. Open `/register` to create an account or `/login` to sign in.
With `npm run dev` on localhost and no email credentials, the check-email screen shows a local preview link for verifying an account or resetting a password.

For live email, configure `AUTH_ORIGIN`, `AUTH_EMAIL_FROM`, and `RESEND_API_KEY` as shown in `.env.example`. Use a verified Resend sender and set `AUTH_ORIGIN` to the public HTTPS origin.

On Vercel, use Node.js 24 and set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in the project environment. Cloudra creates its tables when first connecting. To carry existing accounts and dashboard data over from a local install, import a consistent SQLite backup into the remote database before switching traffic. For a Node host with a persistent disk, set `AUTH_DB_PATH` to the local database file.

Run the account flow integration test with `node --test tests/auth-flow.test.mjs`.

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.
