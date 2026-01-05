---
description: How to deploy NexHub to Vercel (Dev & Production)
---

# NexHub Deployment Workflow

## ⚠️ BEFORE DEPLOYING - ALWAYS CHECK THESE FIRST

1. Verify current branch: `git branch --show-current`
2. Check for uncommitted changes: `git status`
3. Run lint check: `npm run lint`
4. Run type check: `npx tsc --noEmit`

---

## 🌐 Deployment Targets

| Environment | Account | Project | URL |
|-------------|---------|---------|-----|
| **PROD 1** | `arifs-projects-1bbeb983` | `myid-nexhub` | <https://myid-nexhub.vercel.app> |
| **PROD 2** | `arifs-projects-1bbeb983` | `idmy-nexhub` | <https://idmy-nexhub.vercel.app> |
| **DEV** | `arifs-projects-1bbeb983` | `nexhub` | <https://nexhub-dev.vercel.app> |

---

## 📋 Deployment Steps

### Step 1: Deploy to DEV (nexhub-id)

// turbo

```powershell
npx vercel --token=y83O5Cg9Xn7kFeqwLmiNATY2 --scope=ariffend1s-projects --prod --yes
```

### Step 2: Deploy to PROD 1 (idmy-nexhub)

// turbo

```powershell
npx vercel --token=y83O5Cg9Xn7kFeqwLmiNATY2 --scope=arifs-projects --prod --yes 2>&1 | Select-String -Pattern "Production|Error|https://"
```

### Step 3: Deploy to PROD 2 (myid-nexhub) - IF SEPARATE PROJECT
>
> Note: If idmy-nexhub and myid-nexhub are aliases on the same project, Step 2 covers both.
> If they are separate projects, run the deploy command again targeting that project.

---

## ✅ Post-Deployment Verification

1. Check DEV: <https://nexhub-id.vercel.app/login>
2. Check PROD 1: <https://idmy-nexhub.vercel.app/login>
3. Check PROD 2: <https://myid-nexhub.vercel.app/login>

---

## 🔑 Credentials

| Email | Password | Role |
|-------|----------|------|
| `manager@ithub.com` | `123456` | MANAGER |
| `tech@ithub.com` | `123456` | TECHNICIAN |
| `user@ithub.com` | `123456` | EMPLOYEE |
| `support@nexhub.id` | `nexhub-secure-root-2025` | SUPER_ADMIN |
