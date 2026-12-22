# Deploying Edvora to Hostinger (edvora.lk)

Edvora now runs as **one Node.js app**: the Express backend serves the API at
`https://edvora.lk/api/...` and the built React frontend at `https://edvora.lk/`.
No separate frontend hosting and no CORS setup are needed.

```
edvora.lk/            -> React app (frontend/dist)
edvora.lk/api/...     -> Express API (backend/)
edvora.lk/uploads/... -> locally stored uploads (backend/uploads)
```

## What you need
- A Hostinger plan that supports **Node.js web apps** (Business or Cloud web hosting), or a VPS.
- The domain `edvora.lk` added to that Hostinger account.
- A database: **Hostinger MySQL** (recommended, included in the plan) or MongoDB Atlas.
  Moving from Atlas to MySQL is described in `MYSQL_MIGRATION.md`.

## 1. Test the production build locally (optional)
From the project root (`Edvora/`):
```bash
npm run build      # installs backend + frontend deps and builds frontend/dist
npm start          # starts backend/server.js on http://localhost:4000
```
Open http://localhost:4000. You should see the app, and http://localhost:4000/api/health returns `OK`.

## 2. Upload the code
**Option A: Git (recommended).** Push the repo to GitHub and connect it in hPanel.
**Option B: Archive.** Zip the project and upload it.

Either way, leave these out (they are large or private):
`node_modules/`, `frontend/dist/`, `backend/.env`, `next-lms/`, `local_db/`, `lms_backup*`,
`backend/local_data/`, `backup_pre_removal_*/`, and the old `.mp4` files in `backend/uploads/`.

## 3. Create the Node.js app in hPanel
hPanel > Websites > Add website > **Node.js Apps**, choose `edvora.lk`, then use these build settings:

| Setting | Value |
|---|---|
| Node.js version | 22 (or 20) |
| Application type | Express (or Other) |
| Root directory | `/` (the folder with the root `package.json`) |
| Build script | `build` |
| Output directory | *(leave empty)* |
| Entry file | `backend/server.js` |
| Package manager | npm |

## 4. Environment variables
Add these in the app's environment variables screen (see `.env.example`):

| Name | Value |
|---|---|
| `NODE_ENV` | `production` |
| `DB_DRIVER` | `mysql` (or `mongo` to stay on Atlas) |
| `DATABASE_URL` | `mysql://USER:PASSWORD@localhost:3306/DBNAME` (from hPanel > Databases) |
| `MONGO_URI` | only when `DB_DRIVER=mongo` |
| `JWT_SECRET` | a long random string (32+ characters) |
| `CORS_ORIGINS` | `https://edvora.lk,https://www.edvora.lk` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | from Cloudinary > Settings > API Keys; stores images and payment slips |
| `AWS_*` | only if you use S3 for uploads |

Do not set `PORT`; Hostinger provides it.

With MySQL, create the tables once before the first deploy (`npm run db:push`, see
`MYSQL_MIGRATION.md`). With Atlas, allow the Hostinger server's IP address in
MongoDB Atlas > Network Access (or `0.0.0.0/0` if you can't get a fixed IP).

## 5. Deploy and check
Deploy, then open:
- https://edvora.lk : student login page
- https://edvora.lk/admin/login : admin, teacher and super-admin login (/super-admin/login redirects here)
- https://edvora.lk/api/health : `{"status":"OK"}`

Turn on the free SSL certificate for `edvora.lk` in hPanel if it isn't on already,
and point `www.edvora.lk` to the same site.

## Notes
- Images and payment slips are saved in Cloudinary. Other teacher files (PDF, Word, ...) still go
  to `backend/uploads` when S3 is not configured, and a Hostinger redeploy can clear that folder.
- Local development still works as before: `npm run dev:backend` and `npm run dev:frontend`.
