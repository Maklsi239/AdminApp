#!/bin/bash

# Doctor App Startup Script
# Always uses port 8093 for consistency

echo "🏥 Starting Doctor App on Port 8093..."
echo "📱 Admin Panel: Login with 5555000000"
echo "🔧 Boarding Services: Login with 5544400000"
echo ""

# Kill any existing process on port 8093
lsof -ti:8093 | xargs kill -9 2>/dev/null || true

# Start the doctor app
npx expo start --ios --port 8093

