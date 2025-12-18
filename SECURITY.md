# 🔒 Security Policy - NexHub

## 🎯 Our Commitment

NexHub takes security seriously. This document outlines our security practices and how to report vulnerabilities.

---

## 🔐 Protected Information

### What We Protect

- ✅ Database credentials (Neon PostgreSQL)
- ✅ Authentication secrets (NextAuth)
- ✅ API keys and tokens
- ✅ User passwords (hashed with bcrypt)
- ✅ Session tokens
- ✅ Email credentials (if configured)

### What's Safe to Share

- ✅ Application source code (public repo)
- ✅ `.env.example` template (no real values)
- ✅ Documentation
- ✅ Non-sensitive configuration

---

## 🛡️ Security Measures in Place

### 1. Environment Variables

```bash
# All sensitive data stored in environment variables
# NEVER hardcoded in source code
DATABASE_URL - Protected by .gitignore
NEXTAUTH_SECRET - Protected by .gitignore
```

### 2. Git Protection

```gitignore
# .gitignore protects:
.env*           # All environment files
*.secret        # Secret files
*.key           # Encryption keys
credentials/    # Credential directories
*.log           # Log files (may contain sensitive data)
```

### 3. Authentication

- NextAuth.js for secure authentication
- Bcrypt password hashing (10 rounds)
- Secure session management
- CSRF protection built-in

### 4. Database Security

- Neon PostgreSQL with SSL/TLS
- Connection string encryption
- Row-level security (planned)
- Regular backups

### 5. API Security

- Role-based access control (RBAC)
- Input validation on all endpoints
- SQL injection prevention (Prisma ORM)
- XSS protection (React escaping)

---

## 🚨 Reporting a Vulnerability

If you discover a security vulnerability:

### ⚡ For Critical Issues (Immediate Risk)

1. **DO NOT** create a public GitHub issue
2. Email: `support@nexhub.id`
3. Include:
   - Description of the vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (if any)

### 📝 For Non-Critical Issues

1. Create a **private** security advisory on GitHub
2. Or email: `security@nexhub.id`

### ✅ What to Expect

- **24 hours**: Initial response
- **7 days**: Status update
- **30 days**: Fix or mitigation plan

---

## 🔑 Best Practices for Contributors

### Before Committing

```bash
# 1. Check git status
git status

# 2. Verify no sensitive files
git diff

# 3. Double-check .env files are ignored
git check-ignore .env.local
# Should output: .env.local (means it's ignored ✅)
```

### Environment Setup

```bash
# 1. Copy template
cp .env.example .env.local

# 2. Fill in YOUR values (never commit!)
# Edit .env.local with real credentials

# 3. Verify it's ignored
git status
# .env.local should NOT appear in untracked files
```

### Secret Rotation

- 🔄 Rotate `NEXTAUTH_SECRET` every 3-6 months
- 🔄 Update database credentials annually
- 🔄 Regenerate API keys if exposed

---

## 🌐 Production Security

### Vercel Deployment

1. Set environment variables in Vercel dashboard
2. NEVER include secrets in `vercel.json`
3. Use Vercel's secret management
4. Enable automatic HTTPS

### Database (Neon)

1. Use separate databases for dev/staging/prod
2. Enable connection pooling
3. Monitor query performance
4. Regular automated backups

---

## 📋 Security Checklist

### For Developers

- [ ] All secrets in `.env` files (not hardcoded)
- [ ] `.env.local` in `.gitignore`
- [ ] No API keys in client-side code
- [ ] Input validation on all forms
- [ ] SQL queries use Prisma (parameterized)
- [ ] Passwords hashed with bcrypt
- [ ] HTTPS in production
- [ ] Regular dependency updates

### For Deployment

- [ ] Environment variables set in Vercel
- [ ] Database SSL enabled
- [ ] CORS properly configured
- [ ] Rate limiting enabled (if needed)
- [ ] Error messages don't leak info
- [ ] Logs don't contain secrets

---

## 🔍 Security Audits

### Regular Checks

- **Weekly**: Dependency vulnerability scan (`npm audit`)
- **Monthly**: Review access logs
- **Quarterly**: Security policy review
- **Annually**: Full security audit

### Tools

```bash
# Check for vulnerabilities
npm audit

# Fix auto-fixable issues
npm audit fix

# Check production build
npm run build
```

---

## 📚 Additional Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [NextAuth.js Security](https://next-auth.js.org/configuration/options#security)
- [Neon Security Best Practices](https://neon.tech/docs/security)
- [Vercel Security](https://vercel.com/docs/security)

---

## 📞 Contact

- **Security Issues**: <security@nexhub.id>
- **General Support**: <support@nexhub.id>
- **GitHub**: [Issues](https://github.com/YOUR_USERNAME/nexhub/issues) (for non-security bugs)

---

**Last Updated**: 2025-12-18  
**Version**: 1.0  
**Maintained By**: NexHub Security Team
