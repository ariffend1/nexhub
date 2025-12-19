# NexHub Versioning Agreement

**Created:** 2025-12-19  
**Last Updated:** 2025-12-19  
**Status:** ACTIVE

---

## 📌 Format Versi: `vEDITION.MAJOR.MINOR`

```
v4.3.0
│ │ └── MINOR: Bug fix, perbaikan kecil, hotfix
│ └──── MAJOR: Fitur baru, aplikasi baru, perubahan besar
└────── EDITION: Edisi produk (On-Premise / SaaS / Enterprise)
```

---

## 🏷️ EDITION Allocation (Digit Pertama)

| Edition | Untuk | Contoh |
|---------|-------|--------|
| **v4.x.x** | On-Premise Single-Tenant | v4.3.0 ← SEKARANG |
| **v5.x.x** | 🔒 SaaS Multi-Tenant | *Reserved* |
| **v6.x.x** | 🔒 Enterprise Edition | *Reserved* |

---

## 🔢 MAJOR Version (Digit Kedua)

Naik setiap ada **fitur/modul baru** yang bersifat besar:

| v4.X.x | Fitur Major |
|--------|-------------|
| v4.0.x | Base platform (Tickets, Assets, Tasks) |
| v4.1.x | Knowledge Base + Inventory |
| v4.2.x | Purchase Requests + Analytics |
| v4.3.x | Equipment Checkout + Calendar Holidays + PWA ← SEKARANG |
| v4.4.x | *Next major feature...* |
| v4.5.x | *...* |

### Kapan naik MAJOR?

- ✅ Menambah modul/fitur baru (Equipment Checkout, dll)
- ✅ Integrasi API baru yang signifikan
- ✅ Perubahan arsitektur yang tidak breaking

---

## 🔧 MINOR Version (Digit Ketiga)

Naik setiap ada **perbaikan/improvement kecil**:

| v4.3.X | Isi |
|--------|-----|
| v4.3.0 | Release awal fitur |
| v4.3.1 | Bug fix |
| v4.3.2 | Performance improvement |
| v4.3.3 | UI polish |
| v4.3.4 | Hotfix security |

### Kapan naik MINOR?

- ✅ Bug fix
- ✅ UI/UX improvements kecil
- ✅ Performance optimization
- ✅ Security patches
- ✅ Refactoring tanpa fitur baru

---

## 📊 Current State

```
EDITION:  4 (On-Premise Single-Tenant)
MAJOR:    3 (Equipment Checkout + Holidays + PWA)
MINOR:    0 (Initial release)

CURRENT:  v4.3.0
NEXT BUG FIX:     → v4.3.1
NEXT NEW FEATURE: → v4.4.0
SAAS EDITION:     → v5.0.0 (RESERVED)
```

---

## ✅ Rules

1. **EDITION (digit 1)** - Jangan ubah tanpa diskusi
2. **MAJOR (digit 2)** - Naik saat release batch fitur baru
3. **MINOR (digit 3)** - Naik saat bug fix / improvement
4. **Update versi** di akhir batch commit, bukan tiap commit
5. **Lokasi versi**: `src/components/Sidebar.tsx`

---

## 📝 Changelog Summary

| Version | Date | Changes |
|---------|------|---------|
| v4.3.0 | 2025-12-19 | Equipment Checkout, Calendar Holidays, PWA, Widgets, Email Templates, Bulk Import |
| v4.2.x | - | Purchase Requests, Analytics Dashboard |
| v4.1.x | - | Knowledge Base, Inventory Management |
| v4.0.x | - | Core: Tickets, Assets, Tasks, Users |

---

*Dokumen ini sebagai referensi untuk konsistensi versioning NexHub.*
