import { MongoClient } from "mongodb";
const g = globalThis as any;
export async function participants() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI missing");
  g._m ||= new MongoClient(process.env.MONGODB_URI, { maxPoolSize: 5, serverSelectionTimeoutMS: 8000 }).connect();
  return (await g._m).db(process.env.MONGODB_DB || "smart_attendance").collection("participants");
}
