# Ghost AI

> A collaborative AI canvas for turning ideas into architecture diagrams and project specifications.

Ghost AI combines a real-time visual workspace, multiplayer editing, and AI-assisted canvas generation. Create a project, map out systems visually, invite collaborators, and generate a specification from the conversation and diagram.

<!-- Add a product screenshot or demo GIF here:
![Ghost AI workspace](docs/demo.png)
-->

## What you can do

- **Build visual canvases** with a React Flow editor and shapes for architecture diagrams.
- **Collaborate live** with presence, cursors, shared canvas state, undo, and redo powered by Liveblocks.
- **Generate with AI**: describe a system and let the design agent create or modify canvas nodes and connections.
- **Create specifications** from canvas content and chat history with Google AI and Trigger.dev.
- **Organize projects** with ownership, collaborators, rename/delete actions, and archived or draft status.
- **Share by workspace** and control project access through Clerk identities and email collaborators.
- **Persist work** to PostgreSQL through Prisma and store generated assets in Vercel Blob.

## How it works

```text
Clerk authentication
        |
        v
Next.js App Router + React Flow canvas
        |
        +--> Liveblocks rooms (real-time collaboration)
        |
        +--> Prisma / PostgreSQL (projects, collaborators, specs)
        |
        +--> Trigger.dev tasks
                  |
                  +--> Google AI design/spec agents
                  |
                  +--> Liveblocks and Vercel Blob updates
```

## Tech stack

| Area | Technology |
| --- | --- |
| Application | Next.js 16 App Router, React 19, TypeScript |
| Styling/UI | Tailwind CSS 4, Radix/shadcn-style components, Lucide |
| Canvas | React Flow (`@xyflow/react`) |
| Realtime | Liveblocks |
| Authentication | Clerk |
| Database | PostgreSQL, Prisma 7 |
| AI | Google Generative AI via the AI SDK |
| Background jobs | Trigger.dev |
| Storage | Vercel Blob |

## Project structure

```text
app/                  Next.js routes, pages, and API handlers
components/editor/    Canvas, project management, and collaboration UI
lib/                  Prisma, Liveblocks, and project-access helpers
prisma/               Database schema and models
src/trigger/          Trigger.dev AI tasks
types/                Shared TypeScript types
public/               Static assets
```

## Getting started

### Prerequisites

- Node.js 20 or newer
- npm (or another compatible package manager)
- A PostgreSQL database
- Accounts/credentials for:
  - Clerk
  - Liveblocks
  - Google AI
  - Trigger.dev
  - Vercel Blob (if using blob storage)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create `.env.local` in the repository root. Values should come from the corresponding service dashboards; never commit secrets.

```dotenv
# PostgreSQL
DATABASE_URL="postgresql://..."

# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_..."
CLERK_SECRET_KEY="sk_..."

# Liveblocks
LIVEBLOCKS_SECRET_KEY="sk_..."

# Google AI
GOOGLE_GENERATIVE_AI_API_KEY="..."

# Trigger.dev
TRIGGER_PROJECT_REF="..."
TRIGGER_SECRET_KEY="tr_dev_..."

# Vercel Blob
BLOB_READ_WRITE_TOKEN="vercel_blob_rw_..."
```

The app may also recognize Clerk's standard sign-in/sign-up route variables:

```dotenv
NEXT_PUBLIC_CLERK_SIGN_IN_URL="/sign-in"
NEXT_PUBLIC_CLERK_SIGN_UP_URL="/sign-up"
```

### 3. Initialize the database

Generate the Prisma client and apply your schema:

```bash
npx prisma generate
npx prisma db push
```

Use Prisma migrations for team and production workflows where appropriate.

### 4. Start Trigger.dev

In a separate terminal:

```bash
npm run trigger:dev
```

### 5. Start Ghost AI

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm run start` | Run the production build |
| `npm run lint` | Run ESLint |
| `npm run trigger:dev` | Start the Trigger.dev development server |

## Core workflows

### Create and manage projects

Create a project from the editor, open it in a dedicated room, and manage ownership or collaborator access.

### Collaborate on a canvas

Open the same project room in multiple sessions to edit collaboratively. Liveblocks handles realtime room state and participant presence.

### Ask the AI to edit the canvas

Send a prompt through the AI design flow. Trigger.dev executes the design task, and the result is synchronized back to the canvas room.

### Generate a specification

Submit canvas nodes, edges, and chat history to the spec workflow. The Trigger.dev task generates the specification and stores the resulting artifact.

## Deployment

Deploy the Next.js application to your preferred Node.js hosting platform (Vercel is a natural fit) and configure the environment variables listed above.

Also deploy or connect the Trigger.dev tasks from this repository, and ensure production service keys and URLs are configured for:

- Clerk callbacks and allowed origins
- Liveblocks rooms and authorization
- PostgreSQL
- Google AI
- Vercel Blob
- Trigger.dev

Run the production checks before shipping:

```bash
npm run lint
npm run build
```

## Security notes

- Keep service and database secrets in environment variables.
- Restrict project APIs and collaboration rooms to authorized users.
- Review collaborator and sharing policies before exposing the app publicly.
- Rotate credentials if `.env` files or keys are ever committed or shared.

## Contributing

Contributions are welcome.

1. Fork the repository.
2. Create a feature branch:
   ```bash
   git checkout -b feature/my-feature
   ```
3. Make and test your changes.
4. Open a pull request with a clear summary and screenshots for UI updates.

## License

License information has not yet been added to this repository. Please confirm the intended license before distributing or publishing the project.
