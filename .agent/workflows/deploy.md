---
description: How to deploy NexHub to Vercel (Development Only)
---

# NexHub Deployment Workflow

> [!IMPORTANT]
> **AKUN AKTIF**: Hanya `ariffend1s-projects` yang digunakan untuk development.
> **JANGAN SENTUH**: Akun `arifs-projects` sampai ada perintah lebih lanjut.

## ⚠️ BEFORE DEPLOYING - ALWAYS CHECK THESE FIRST

1. Verify current branch: `git branch --show-current`
2. Check for uncommitted changes: `git status`
3. Run lint check: `npm run lint`
4. Run type check: `npx tsc --noEmit`

---

## 🌐 Deployment Target

| Environment | Account | Project | Token | URL |
|-------------|---------|---------|-------|-----|
| **DEV** | `ariffend1s-projects` | `nexhub` | `M2yIJQlxFdEJCdsVDhEmfKXR` | <https://nexhub-id.vercel.app> |

---

## 📋 Deployment Steps

### Deploy to DEV (ariffend1s-projects)

// turbo

```powershell
npx vercel --token=M2yIJQlxFdEJCdsVDhEmfKXR --scope=ariffend1s-projects --prod --yes
```

---

## ✅ Post-Deployment Verification

1. Open: <https://nexhub-id.vercel.app/login>
2. Test login with credentials below

---

## 🔑 Credentials

| Email | Password | Role |
|-------|----------|------|
| `manager@ithub.com` | `123456` | MANAGER |
| `tech@ithub.com` | `123456` | TECHNICIAN |
| `user@ithub.com` | `123456` | EMPLOYEE |
| `support@nexhub.id` | `nexhub-secure-root-2025` | SUPER_ADMIN |
