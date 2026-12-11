#!/bin/sh
set -e

# Start the Python face service in the background
cd /app/face-service
uvicorn main:app --host 127.0.0.1 --port 8000 &

# Wait (up to 2 minutes) until it has loaded its models
i=0
until curl -sf http://127.0.0.1:8000/health > /dev/null; do
  i=$((i + 1))
  if [ "$i" -ge 120 ]; then
    echo "The face service did not start" >&2
    exit 1
  fi
  sleep 1
done

# Start Next.js in the foreground
cd /app/web
export HOSTNAME=0.0.0.0
exec node server.js