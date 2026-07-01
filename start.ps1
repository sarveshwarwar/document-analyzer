# AI Notes App — Single server startup
Write-Host "Building frontend..." -ForegroundColor Cyan
cd "D:\notes app\frontend"
npm run build | Out-Null

Write-Host "Starting AI Notes on http://localhost:8000 ..." -ForegroundColor Green
cd "D:\notes app\backend"
python -m uvicorn main:app --reload --port 8000
