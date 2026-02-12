# Self-Hosting NexHub

This guide explains how to deploy NexHub on your own server (VPS, On-Premise, Coolify) using Docker.

## Prerequisites

- **Docker** and **Docker Compose** installed on your server.
- A domain name (optional, but recommended for production).

## Deployment Steps

### 1. Prepare Environment Variables

Create a `.env` file in the root directory (or configure these in your deployment tool like Coolify).

**Required Variables:**

- `DATABASE_URL`: Connection string to your PostgreSQL database.
- `NEXTAUTH_SECRET`: A long, random string (run `openssl rand -base64 32` to generate).
- `NEXTAUTH_URL`: The full URL of your site (e.g., `https://nexhub.com`).

**Example `.env`:**

```env
DATABASE_URL="postgresql://user:password@localhost:5432/nexhub?schema=public"
NEXTAUTH_SECRET="your-secure-random-secret-key"
NEXTAUTH_URL="http://localhost:3000"
```

### 2. Run with Docker Compose

If you are using the included `docker-compose.yml`, it sets up both the App and a PostgreSQL database for you.

```bash
# Build and start the containers in the background
docker-compose up -d --build
```

Access the app at `http://localhost:3000`.

### 3. Deploying using Coolify

1. **Source:** Connect your Git repository to Coolify.
2. **Build Pack:** Select **Docker Compose** or **Nixpacks** (NexHub is compatible with both).
   - If using **Docker Compose**, point to the `docker-compose.yml` file.
   - If using **Nixpacks**, it will auto-detect Next.js.
3. **Environment Variables:** detailed in step 1.
4. **Deploy!**

## Updates

To update the application:

1. `git pull` the latest changes.
2. Re-run `docker-compose up -d --build`.

## Troubleshooting

- **Database Connection:** Ensure `DATABASE_URL` is correct and reachable from inside the Docker container.
- **Image Optimization:** We use `sharp` for image optimization. If images fail to load, check the logs for errors related to `sharp` or memory limits.
