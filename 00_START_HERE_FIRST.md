# 🚀 Start Here First

Welcome to the **AI Question Paper Generator**! Follow these steps to get running.

## Step 1: Install MongoDB

- **Option A:** Install [MongoDB Community](https://www.mongodb.com/try/download/community) locally
- **Option B:** Use [MongoDB Atlas](https://www.mongodb.com/atlas) (free tier) – create a cluster and copy the connection string

## Step 2: Backend

```bash
cd ai-question-generator/backend
npm install
cp .env.example .env
```

Edit `.env`:
```
PORT=5001
MONGODB_URI=mongodb://localhost:27017/ai-question-generator
JWT_SECRET=change-this-to-a-random-secret
GROQ_API_KEY=your-groq-api-key  # Optional - for AI question generation
GROQ_MODEL=llama-3.1-8b-instant
```

```bash
npm run dev
```

You should see: `✅ MongoDB connected` and `🚀 Server running on http://localhost:5001`

## Step 3: Frontend

Open a **new terminal**:

```bash
cd ai-question-generator/frontend
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

## Step 4: Create Account & Use

1. Click **Register** and create an account
2. Add a **Subject** (e.g. Mathematics)
3. Add **Questions** (manually or use AI Generate if you have a Groq key)
4. Go to **Create Paper** and build your first paper!

## Troubleshooting

- **MongoDB connection failed:** Ensure MongoDB is running (`mongod`) or your Atlas URI is correct
- **CORS errors:** Backend must run on port 5001; frontend proxies `/api` to it
- **AI Generate fails:** Add a valid `GROQ_API_KEY` to backend `.env`

Enjoy! 🎓
