$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Starting DocuMind AI..." -ForegroundColor Cyan

# Start backend in background job
$backend = Start-Job -ScriptBlock {
    param($dir)
    Set-Location $dir
    & uvicorn main:app --reload --port 8000
} -ArgumentList "$root\backend"

# Start frontend in background job
$frontend = Start-Job -ScriptBlock {
    param($dir)
    Set-Location $dir
    & node "C:\Program Files\nodejs\node_modules\npm\bin\npm-cli.js" run dev -- --port 5173
} -ArgumentList "$root\frontend"

Write-Host ""
Write-Host "  Backend  -> http://localhost:8000" -ForegroundColor Green
Write-Host "  Frontend -> http://localhost:5173" -ForegroundColor Green
Write-Host "  API Docs -> http://localhost:8000/docs" -ForegroundColor Green
Write-Host ""
Write-Host "Press Ctrl+C to stop both servers." -ForegroundColor Yellow
Write-Host ""

try {
    while ($true) {
        # Stream output from both jobs
        Receive-Job $backend, $frontend
        Start-Sleep -Milliseconds 500
    }
} finally {
    Write-Host "`nStopping servers..." -ForegroundColor Red
    Stop-Job $backend, $frontend
    Remove-Job $backend, $frontend -Force
}
