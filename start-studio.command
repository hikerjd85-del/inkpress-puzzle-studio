#!/bin/bash
cd "$(dirname "$0")"
if [ ! -d "node_modules" ]; then
  echo "Installing dependencies..."
  npm install
fi
(sleep 2 && open "http://localhost:3000") &
echo "Starting InkPress Puzzle Studio at http://localhost:3000"
npm run dev
