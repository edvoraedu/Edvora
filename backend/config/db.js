import mongoose from "mongoose";
import dns from "dns";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Explicitly load .env from backend directory
dotenv.config({ path: path.join(__dirname, '..', '.env') });
dotenv.config();

// Only configure public DNS if using MongoDB Atlas SRV URI
const uriToCheck = process.env.MONGO_URI || process.env.MONGODB_URI || "";
if (uriToCheck.startsWith("mongodb+srv://")) {
  try {
    dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1', '1.0.0.1']);
    // Fallback dns.lookup for *.mongodb.net to use dns.resolve4 (c-ares / public DNS)
    // because Windows getaddrinfo() ignores dns.setServers() and may return ENOTFOUND on ISP DNS.
    const origLookup = dns.lookup;
    dns.lookup = (hostname, options, callback) => {
      if (typeof options === "function") {
        callback = options;
        options = {};
      }
      if (hostname && hostname.endsWith(".mongodb.net")) {
        return dns.resolve4(hostname, (err, addresses) => {
          if (!err && addresses && addresses.length > 0) {
            if (options && options.all) {
              return callback(null, addresses.map((address) => ({ address, family: 4 })));
            }
            return callback(null, addresses[0], 4);
          }
          return origLookup.call(dns, hostname, options, callback);
        });
      }
      return origLookup.call(dns, hostname, options, callback);
    };
  } catch (dnsErr) {
    // Custom DNS setting may not be permitted in some container environments; proceed with default
  }
}

// DB_DRIVER=mysql (or a DATABASE_URL without MONGO_URI) stores everything in MySQL through
// Prisma. DB_DRIVER=mongo keeps the old MongoDB Atlas connection.
export const getDbDriver = () => {
  const d = (process.env.DB_DRIVER || "").toLowerCase();
  if (d === "mysql" || d === "mongo") return d;
  if (process.env.DATABASE_URL && !(process.env.MONGO_URI || process.env.MONGODB_URI)) return "mysql";
  return "mongo";
};

const connectMySQLDB = async () => {
  try {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
    console.log(`🔌 Attempting MySQL connection to: ${process.env.DATABASE_URL.replace(/\/\/[^@]*@/, "//***:***@")} ...`);
    // Loaded only in MySQL mode, so the Mongo setup works without Prisma installed.
    const { connectMySQL } = await import("../db/sql/index.js");
    const { version } = await connectMySQL(mongoose);
    console.log(`✅ Database Connected Successfully (MySQL ${version})`);
    return true;
  } catch (err) {
    console.error("❌ MySQL connect error:", err.message);
    console.error("   Check DATABASE_URL (mysql://USER:PASSWORD@HOST:3306/DBNAME) and that `npx prisma db push` was run.");
    return false;
  }
};

export const connectDB = async () => {
  if (getDbDriver() === "mysql") return connectMySQLDB();
  try {
    let uri = process.env.MONGO_URI || process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/lms?directConnection=true";
    
    // Auto-add directConnection for local mongodb standalone instances if not present
    if (uri.includes("127.0.0.1") || uri.includes("localhost")) {
      if (!uri.includes("directConnection")) {
        uri += (uri.includes("?") ? "&" : "?") + "directConnection=true";
      }
    }
    
    console.log(`🔌 Attempting MongoDB connection to: ${uri.replace(/\/\/[^@]*@/, '//***:***@')} ...`);
    
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 15000,
      // Keep connections open: opening a new one to Atlas takes several round trips,
      // which made a page's first requests slow.
      minPoolSize: 8,
      maxPoolSize: 40,
      family: 4,
    });
    
    console.log("✅ Database Connected Successfully");
    return true;
  } catch (err) {
    console.error("❌ DB connect error:", err.message);
    console.error("\n Connection or DNS Resolution Issue Detected!");
    console.error("If using MongoDB Atlas SRV records, check your DNS or connection string.");
    console.error("\n Troubleshooting Checklist:");
    console.error("   1. Verify MONGO_URI / MONGODB_URI environment variable is set in your host settings (e.g. Render environment variables)");
    console.error("   2. Ensure 0.0.0.0/0 (all IP addresses) is allowed in MongoDB Atlas Network Access IP Access List");
    console.error("   3. Check database user username & password in MONGO_URI");
    console.error("\n Server will continue running so port health checks pass, but DB operations will fail until connected.");
    return false;
  }
};

