# NexHub Versioning Agreement

**Created:** 2025-12-19  
**Status:** ACTIVE

---

## 📌 Semantic Versioning: `MAJOR.MINOR.PATCH`

| Component | Kapan Berubah | Contoh |
|-----------|---------------|--------|
| **MAJOR** | Breaking changes, arsitektur baru | v4 → v5 |
| **MINOR** | Fitur baru (backward compatible) | v4.3 → v4.4 |
| **PATCH** | Bug fix, hotfix | v4.3.0 → v4.3.1 |

---

## 🏷️ Version Allocation

### v4.x.x - Current Production (On-Premise)

Single-tenant, self-hosted version.

| Version | Features |
|---------|----------|
| v4.0.x | Base platform + Bug fixes |
| v4.1.x | Equipment Checkout + Calendar Holidays |
| v4.2.x | Asset Detail + Maintenance Dashboard |
| v4.3.x | PWA + Dashboard Widgets + Email Templates + Bulk Import |
| v4.4.x | *Next features...* |

### v5.x.x - RESERVED: SaaS Multi-Tenant

Multi-tenant dengan:

- Workspace isolation
- Row-level security
- Subscription billing
- Custom domains

### v6.x.x - RESERVED: Enterprise Edition

Enterprise dengan:

- SSO/SAML
- Advanced audit
- Custom integrations
- On-prem + Cloud hybrid

---

## 📋 Rules

1. **Jangan skip MAJOR version** tanpa diskusi
2. **v5 HANYA untuk SaaS** - jangan gunakan untuk fitur lain
3. **Update version di akhir batch commit**, bukan setiap commit
4. **Version tercatat di:**
   - `src/components/Sidebar.tsx` (header + footer)
   - Git commit message

---

## 🔄 Current Status

```
CURRENT VERSION: v4.3.0
NEXT PATCH:      v4.3.1 (bug fixes)
NEXT MINOR:      v4.4.0 (new features)
RESERVED:        v5.x.x (SaaS)
```

---

## ✅ Agreement Checklist

- [x] v4.x.x = On-Premise Single-Tenant
- [x] v5.x.x = SaaS Multi-Tenant (RESERVED)
- [x] v6.x.x = Enterprise Edition (RESERVED)
- [x] Version update setelah fitur complete, bukan per-commit
- [x] Diskusi dulu sebelum MAJOR version bump

---

*Document ini sebagai referensi untuk konsistensi versioning.*
