#!/bin/bash
# Launch SF Apartment Finder
cd "$(dirname "$0")"
lsof -ti:8099 | xargs kill 2>/dev/null
python3 -m http.server 8099 &
sleep 1
open http://localhost:8099
