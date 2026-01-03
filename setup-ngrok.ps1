#!/usr/bin/env powershell
# Quick Setup for n8n Workflow with ngrok

Write-Host "=== FreelanceMatch n8n Workflow Setup ===" -ForegroundColor Cyan
Write-Host ""

# Check if ngrok is installed
$ngrokExists = Get-Command ngrok -ErrorAction SilentlyContinue
if (-not $ngrokExists) {
    Write-Host "⚠️  ngrok is not installed" -ForegroundColor Yellow
    Write-Host "Install from: https://ngrok.com/download" -ForegroundColor Yellow
    Write-Host "Or via npm: npm install -g ngrok" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "After installing ngrok, run:" -ForegroundColor Green
    Write-Host "ngrok http 3001" -ForegroundColor Green
    exit 1
}

Write-Host "✓ ngrok found" -ForegroundColor Green
Write-Host ""

# Check if backend is running
Write-Host "Checking if backend is running on port 3001..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3001/api/webhook" -Method POST -Body '{}' -ContentType "application/json" -ErrorAction SilentlyContinue
    Write-Host "✓ Backend is running" -ForegroundColor Green
} catch {
    Write-Host "⚠️  Backend is not running" -ForegroundColor Yellow
    Write-Host "Start it with: npm run server" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Starting ngrok tunnel..." -ForegroundColor Cyan
Write-Host "Keep this window open while using n8n workflow" -ForegroundColor Yellow
Write-Host ""

# Start ngrok
ngrok http 3001 --log=stdout
