# Vercel Deployment Secrets & Notes (LOCAL ONLY)
>
> ⚠️ DO NOT COMMIT THIS FILE TO GITHUB ⚠️

## 1. Development Environment

- **Account Scope**: `ariffend1s-projects`
- **User**: `ariffend1`
- **Project Name**: `nexhub`
- **URL**: [https://nexhub-id.vercel.app](https://nexhub-id.vercel.app)
- **Notes**: Used for testing and preview.

## 2. Production Environment

- **Account Scope**: `arifs-projects-1bbeb983`
- **User**: `arifs-projects`
- **Token**: `y83O5Cg9Xn7kFeqwLmiNATY2` (Access Token for CLI)
- **Targets**:
    1. **idmy-nexhub**: [https://idmy-nexhub.vercel.app](https://idmy-nexhub.vercel.app)
    2. **myid-nexhub**: [https://myid-nexhub.vercel.app](https://myid-nexhub.vercel.app)

## 3. Deployment Commands (Cheat Sheet)

### Deploy to DEV

```bash
# Link to Dev Account first
npx vercel link --scope ariffend1s-projects
npx vercel deploy
```

### Deploy to PROD (Using Token)

```bash
# No need to link, just use token
# Target 1
npx vercel deploy --prod --token y83O5Cg9Xn7kFeqwLmiNATY2 --name idmy-nexhub --yes

# Target 2
npx vercel deploy --prod --token y83O5Cg9Xn7kFeqwLmiNATY2 --name myid-nexhub --yes
```
