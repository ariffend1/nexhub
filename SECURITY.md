# 🔒 Security Guidelines for NexHub

## 1. Environment Variables & Credentials

### ✅ DO:
- ✅ Use `.env.example` as a template (commit this)
- ✅ Create `.env` locally and NEVER commit it
- ✅ Use strong, unique passwords (minimum 16 characters)
- ✅ Generate secure secrets: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- ✅ Use different credentials for dev, staging, and production
- ✅ Rotate secrets every 3-6 months
- ✅ Use GitHub Secrets for CI/CD pipelines
- ✅ Store credentials in secure vaults (1Password, LastPass, AWS Secrets Manager)

### ❌ DON'T:
- ❌ Commit `.env` file to Git
- ❌ Share credentials via email or chat
- ❌ Use default or weak passwords
- ❌ Use the same credentials across multiple environments
- ❌ Log sensitive information
- ❌ Commit API keys, tokens, or secrets
- ❌ Share .env file in Slack, Discord, or any communication platform

---

## 2. Database Security

### PostgreSQL Configuration
```sql
-- Use strong password
CREATE ROLE nexhub_user WITH PASSWORD 'your-strong-password-here';

-- Limit privileges
ALTER ROLE nexhub_user WITH LOGIN;
GRANT CONNECT ON DATABASE nexhub TO nexhub_user;
GRANT USAGE ON SCHEMA public TO nexhub_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO nexhub_user;
```

### Best Practices
- ✅ Use SSL/TLS for database connections
- ✅ Enable encryption at rest
- ✅ Configure firewall rules (whitelist IPs)
- ✅ Regular backups with encryption
- ✅ Monitor database access and queries
- ✅ Use connection pooling (PgBouncer, pgPool)
- ✅ Enable query logging for audit trails

---

## 3. Authentication & Authorization

### NextAuth.js Configuration
- ✅ Use HTTPS in production (enforce with `use_strict` mode)
- ✅ Set secure cookie flags:
  ```typescript
  cookies: {
    sessionToken: {
      name: 'next-auth.session-token',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production'
      }
    }
  }
  ```
- ✅ Implement CSRF protection
- ✅ Use JWT with expiration (15-30 minutes)
- ✅ Implement refresh token rotation
- ✅ Enable 2FA for admin accounts

### User Management
- ✅ Verify email addresses before granting access
- ✅ Implement rate limiting on login attempts
- ✅ Log all authentication events
- ✅ Implement password complexity requirements
- ✅ Force password change after 90 days
- ✅ Disable accounts after 30 days of inactivity

---

## 4. API Security

### CORS Configuration
```typescript
const corsOptions = {
  origin: process.env.NEXTAUTH_URL,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
};
```

### API Endpoints
- ✅ Validate all input data with Zod schemas
- ✅ Implement rate limiting (e.g., 100 requests/minute)
- ✅ Use authentication middleware on all endpoints
- ✅ Implement role-based access control (RBAC)
- ✅ Return minimal error messages (no stack traces)
- ✅ Log all API requests and responses
- ✅ Sanitize output to prevent XSS attacks

---

## 5. Data Protection

### Sensitive Data Handling
- ✅ Encrypt sensitive fields in database (passwords, tokens, SSNs)
- ✅ Use bcrypt for password hashing (minimum 10 rounds)
- ✅ Implement data masking in logs and error messages
- ✅ Use HTTPS for all data in transit
- ✅ Implement data retention policies
- ✅ Secure deletion of data after retention period

### Example Password Hashing
```typescript
import bcrypt from 'bcrypt';

const hashedPassword = await bcrypt.hash(password, 10);
const isValid = await bcrypt.compare(inputPassword, hashedPassword);
```

---

## 6. Deployment Security

### Production Checklist
- ✅ Use environment variables for all configuration
- ✅ Enable HTTPS/TLS everywhere
- ✅ Configure security headers:
  ```typescript
  // next.config.js
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-XSS-Protection', value: '1; mode=block' },
        { key: 'Strict-Transport-Security', value: 'max-age=31536000' }
      ]
    }]
  }
  ```
- ✅ Enable Web Application Firewall (WAF)
- ✅ Regular security scanning and vulnerability assessments
- ✅ Implement DDoS protection
- ✅ Monitor and alert on suspicious activities
- ✅ Use CDN with DDoS protection
- ✅ Regular security patches and updates

---

## 7. Monitoring & Logging

### What to Log
- ✅ All authentication attempts (success and failure)
- ✅ Authorization failures
- ✅ Database schema changes
- ✅ File uploads/downloads
- ✅ API errors and exceptions
- ✅ Admin activities

### What NOT to Log
- ❌ Passwords or authentication tokens
- ❌ API keys or secrets
- ❌ Credit card or sensitive financial data
- ❌ Personal identification numbers
- ❌ Health information

### Log Storage
- ✅ Store logs securely with encryption
- ✅ Implement log retention policies (e.g., 90 days)
- ✅ Use centralized logging service (CloudWatch, DataDog, ELK)
- ✅ Set up alerts for suspicious activities
- ✅ Regular log audits and reviews

---

## 8. Incident Response

### In Case of a Security Breach
1. ✅ Immediately revoke compromised credentials
2. ✅ Rotate all secrets and keys
3. ✅ Review access logs for unauthorized access
4. ✅ Notify users if personal data was exposed
5. ✅ Perform security audit
6. ✅ Update security measures to prevent recurrence
7. ✅ Document incident and remediation steps

---

## 9. Regular Security Practices

### Weekly
- ✅ Review access logs
- ✅ Check for failed login attempts
- ✅ Monitor resource usage

### Monthly
- ✅ Review user permissions and access
- ✅ Update dependencies: `npm audit`
- ✅ Run security scans
- ✅ Review backup integrity

### Quarterly
- ✅ Full security audit
- ✅ Penetration testing
- ✅ Rotate long-lived secrets
- ✅ Update security policies

### Annually
- ✅ Full security assessment
- ✅ Compliance audit (if applicable)
- ✅ Infrastructure review
- ✅ Update disaster recovery plan

---

## 10. Resources & References

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [NextAuth.js Security](https://next-auth.js.org/getting-started/example)
- [PostgreSQL Security](https://www.postgresql.org/docs/current/sql-syntax.html)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
- [NIST Cybersecurity Framework](https://www.nist.gov/cyberframework)

---

## Questions?

For security concerns or vulnerabilities, please report to: **security@nexhub.id**

**Never disclose security vulnerabilities publicly!**
