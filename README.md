# Tracking Link Service

A simplified tracking link service built with Node.js, MongoDB, and Redis. Create short links for marketing campaigns with click analytics and multi-tenant support.

## 🚀 Features

- **Link Creation**: Generate short links with custom vanity aliases or auto-generated codes
- **Link Resolution**: Fast redirect simulation with Redis caching
- **Analytics**: Track total clicks and daily breakdowns with date range filtering
- **Multi-tenancy**: Support for multiple accounts and campaigns
- **Rate Limiting**: Per-campaign and per-account request throttling
- **High Performance**: Redis caching and pipeline operations for analytics

**Tech Stack:**
- **Node.js + Express**: Fast API server
- **MongoDB**: Document database for link storage
- **Redis**: Caching and analytics counters
- **Mongoose**: MongoDB ODM
- **ioredis**: Redis client

## 📋 Prerequisites

- **Node.js** (v18 or higher)
- **MongoDB** (local)
- **Redis** (local)

## 🛠️ Installation

### 1. Clone and Install Dependencies
```bash
npm install
```

### 2. Set Up Environment Variables
Create a `.env` file in the project root:

```env
PORT=3000
MONGO_URI=mongodb://localhost:27017/tracking_links
REDIS_URL=redis://127.0.0.1:6379
BASE_SHORT_URL=http://localhost:3000
RATE_LIMIT_PER_MINUTE=30
```

### 3. Start Required Services

**Services**
```bash
# MongoDB and redis (macOS with Homebrew)
brew services start mongodb/brew/mongodb-community
brew services start redis
```
### 4. Start the Application
```bash
npm run dev
```

The server will start on `http://localhost:3000`

## 🧪 Testing

Run the test suite:
```bash
npm test
```

**Test Coverage:**
- Link creation with vanity aliases
- Rate limiting (per-campaign and per-account)
- Link resolution and caching
- Analytics with date range filtering

**Test Framework:** Jest with MongoDB Memory Server and ioredis-mock

## 🛠️ Development

### Scripts
```bash
npm run dev        # Start development server
npm start          # Start production server
npm test           # Run tests with Jest
```

### Local Happy flow

# 1. Create a link
curl -X POST http://localhost:3000/links \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example.com/test-page",
    "campaignId": "test-campaign",
    "vanity": "highlevelproj1",
    "accountId": "acc_1"
  }'

# 2. Click the link a few times
curl -H "accountid: acc_1" http://localhost:3000/highlevelproj1

# 3. Check analytics
curl -H "accountid: acc_1" http://localhost:3000/links/highlevelproj1/stats

# 4. Check analytics for today
curl -H "accountid: acc_1" "http://localhost:3000/links/highlevelproj1/stats?startDate=2025-01-20&endDate=2025-01-20"