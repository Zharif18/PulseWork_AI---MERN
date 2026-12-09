# PulseWorks AI — Full-Stack Workspace Task Management Platform

## Project Structure
- `PulseWork_AI/server/` — Node.js + Express + Mongoose REST API (`/api/v1/...`)
- `PulseWork_AI/client/` — React + Vite SPA client (`SCR-01` through `SCR-05`)

## Connecting MongoDB
Open `server/.env` and set `MONGODB_URI`:

- **Local MongoDB:**
  ```env
  MONGODB_URI=mongodb://127.0.0.1:27017/pulseworks_ai
  ```
- **MongoDB Atlas (Cloud):**
  1. Create a cluster in MongoDB Atlas and add a database user.
  2. Allow network access (e.g., your IP or `0.0.0.0/0` for testing).
  3. Copy the connection string into `server/.env`:
     ```env
     MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/pulseworks_ai?retryWrites=true&w=majority
     ```

Optional: Set `GEMINI_API_KEY` in `server/.env` for Gemini-powered task summaries and document Q&A (falls back automatically to local context synthesis when omitted).

## Running the Project
1. **Seed demo accounts (admin + member + sample tasks):**
   ```powershell
   cd "PulseWork_AI/server"
   npm run seed
   ```
   - Admin login: `admin@pulseworks.ai` / `Admin@123`
   - Member login: `member@pulseworks.ai` / `Member@123`

2. **Start the backend server (port 5000):**
   ```powershell
   cd "PulseWork_AI/server"
   npm run dev
   ```

3. **Start the frontend client (port 5173) in a second terminal:**
   ```powershell
   cd "PulseWork_AI/client"
   npm run dev
   ```

4. **Run automated backend tests:**
   ```powershell
   cd "PulseWork_AI/server"
   npm test
   ```
