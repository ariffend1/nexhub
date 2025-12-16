# Fix all console.error(message, error) references
# This script removes the orphaned 'error' parameter from console.error calls

$files = Get-ChildItem -Path ".\src" -Include "*.ts","*.tsx" -Recurse
$fixedCount = 0
$totalFiles = 0

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    $originalContent = $content
    
    # Pattern 1: console.error('message', error)
    $content = $content -replace "console\.error\(([^)]+),\s*error\)", 'console.error($1)'
    
    # Pattern 2: console.error("message", error)
    $content = $content -replace 'console\.error\(([^)]+),\s*error\)', 'console.error($1)'
    
    if ($content -ne $originalContent) {
        Set-Content -Path $file.FullName -Value $content -NoNewline
        Write-Host "Fixed: $($file.FullName)" -ForegroundColor Green
        $fixedCount++
    }
    $totalFiles++
}

Write-Host "`nTotal files scanned: $totalFiles" -ForegroundColor Cyan
Write-Host "Files fixed: $fixedCount" -ForegroundColor Green
Write-Host "`nAll console.error references have been cleaned up!" -ForegroundColor Yellow
