# Productivity

Personal productivity app — assignments tracker, spending tracker, games.

## Structure

```
frontend/   React + Vite + Tailwind
backend/    Flask + SQLite
mobile/     React Native + Expo (receipt scanner)
```

## Start

**All at once** (opens backend + frontend + browser)
```
start\prod.cmd
```

**Backend only**
```bash
python -m backend.app
```

**Frontend only**
```bash
cd frontend
npm run dev
```

**Mobile**
```powershell
cd mobile
$env:NGROK_AUTHTOKEN = "your_token"
.\node_modules\.bin\expo start --tunnel
```
