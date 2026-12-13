# Moving Edvora from MongoDB Atlas to MySQL

Edvora can now store all its data in **MySQL** (Hostinger's MySQL/MariaDB) instead of
MongoDB Atlas. The switch is one environment variable:

| `DB_DRIVER` | Database used | Needs |
|---|---|---|
| `mysql` | MySQL through Prisma | `DATABASE_URL` |
| `mongo` | MongoDB Atlas (old setup) | `MONGO_URI` |

If `DB_DRIVER` is not set, the app uses MySQL when only `DATABASE_URL` is set, otherwise Mongo.

## How it works

- `backend/prisma/schema.prisma` defines one MySQL table per Mongoose model (38 tables).
  Ids stay 24-character strings, so every existing id and link (student, course, lesson...)
  is the same after the copy. Lists and sub-documents (attachments, salary payments,
  quiz questions, joined students, ...) are stored as JSON columns.
- `backend/db/sql/` plugs those tables into Mongoose. The models, controllers and routes
  did not change: Mongoose still builds the queries, and the SQL layer runs them on MySQL.
  Simple filters run in SQL; everything is then checked with the same rules MongoDB uses
  (via the `mingo` library), so `$regex`, `$in`, `$or`, array fields, `$inc`, `$push`,
  aggregations etc. behave exactly as before.
- New code can also use Prisma directly: `import { getPrisma } from '../db/sql/index.js'`.
- When you add or change a Mongoose model: run `npm run db:schema` in `backend/`
  (regenerates `prisma/schema.prisma`), review the diff, then `npm run db:push`.

## One-time move (about 30 minutes)

Do steps 1-4 from your own PC, in the `Edvora-1` folder.

1. **Create the database** in hPanel > Databases > MySQL Databases (note the database
   name, user and password). In hPanel > Databases > **Remote MySQL**, allow your PC's IP
   so you can reach it from home. hPanel shows the host name to use from outside.

2. **Install** (once): `npm --prefix backend install` (this also runs `prisma generate`).

3. **Create the tables** in the Hostinger database:
   ```bash
   cd backend
   set DATABASE_URL=mysql://USER:PASSWORD@REMOTE_HOST:3306/DBNAME      (Windows cmd)
   npx prisma db push
   ```
   (PowerShell: `$env:DATABASE_URL="mysql://..."`)

4. **Copy the data from Atlas** (Atlas is only read, nothing is deleted there):
   ```bash
   set MONGO_URI=mongodb+srv://...your Atlas string...
   npm run db:copy-from-mongo
   ```
   It prints a table with, for every collection, how many documents were in Mongo and
   how many rows were copied. Every line should match. Safe to run again with `--wipe`
   (`node scripts/migrateMongoToMysql.js --wipe`), which empties the MySQL tables first.
   Run it once as a test, then again right before you switch, so the newest
   registrations are included.

5. **Switch the live site**: in hPanel > your Node.js app > Environment variables set
   `DB_DRIVER=mysql` and `DATABASE_URL=mysql://USER:PASSWORD@localhost:3306/DBNAME`
   (on Hostinger itself the host is `localhost`), then redeploy.
   Check https://edvora.lk/api/health and log in as admin, teacher and student.

6. **Going back** is one change: set `DB_DRIVER=mongo` and redeploy. Atlas still has the
   data as it was at the time of the copy. Keep Atlas for a few weeks before deleting it.

## Tested

- Local MariaDB 10.11 (same family Hostinger uses) and local MongoDB, same backend code.
- Admin login, teacher account create/update/login, subject + course + video lesson +
  Zoom live class by a teacher, student signup with course and promo code, admin
  approval, student login, live class join, video session/retry/source/events, teacher
  and admin video tracking, teacher insights, video unlock grants, finance summary.
- All 65 GET endpoints return the same status codes on MySQL and on MongoDB, and the
  admin overview/insights/registrations/promo/video statistics responses are identical.
- Copy script: Mongo -> MySQL, all rows copied, app runs on the copied data.

## Limits to know

- Queries the SQL layer cannot express in SQL (for example `$regex` or filters on list
  fields) read that table and filter in Node. Fine for an institute's data size
  (thousands of rows); if a table grows very large, move that query to Prisma.
- No multi-document transactions (the app does not use them).
