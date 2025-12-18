# PowerShell script to setup Neon database
$env:DATABASE_URL = "postgresql://neondb_owner:npg_CSU9nlNF0OYf@ep-withered-water-a1p0ficg-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"

Write-Host "[1/3] Syncing database schema..." -ForegroundColor Cyan
npx prisma db push --skip-generate

if ($LASTEXITCODE -eq 0) {
    Write-Host "SUCCESS: Database schema synced!" -ForegroundColor Green
    
    Write-Host "`n[2/3] Seeding database with test users..." -ForegroundColor Cyan
    $compilerOptions = '{"module":"CommonJS"}'
    npx ts-node --compiler-options $compilerOptions prisma/seed.ts
    
    Write-Host "`n[3/3] Creating Super Admin user..." -ForegroundColor Cyan
    npx ts-node --compiler-options $compilerOptions prisma/seed-super-admin.ts
    
    Write-Host "`n=== SETUP COMPLETE ===" -ForegroundColor Green
    Write-Host "`nSuper Admin Credentials:" -ForegroundColor Yellow
    Write-Host "  Portal: /root" -ForegroundColor White
    Write-Host "  Email: support@nexhub.id" -ForegroundColor White
    Write-Host "  Password: nexhub-secure-root-2025" -ForegroundColor White
}
else {
    Write-Host "ERROR: Database sync failed!" -ForegroundColor Red
}
