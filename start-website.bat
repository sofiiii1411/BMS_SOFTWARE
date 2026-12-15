@echo off
cd /d D:\BMS_SOFTWARE
start "" /B node scripts\serve-permanent.mjs
echo BMS SENTINELAI-X is running at http://localhost:4173/
start http://localhost:4173/
