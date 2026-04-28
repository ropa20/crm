import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';
dotenv.config();

async function run() {
  const uri = process.env.MONGODB_URI || "mongodb+srv://admin:admin@yastudy.mrdz2.mongodb.net/?retryWrites=true&w=majority&appName=yastudy";
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db('mydatabase');
  
  try {
    // Rename back to original name to restore production
    await db.collection("student-database-new").rename("student-database-backup");
    console.log("✅ Successfully renamed 'student-database-new' BACK to 'student-database-backup'");
    console.log("   Production should now work again!");
  } catch (error) {
    console.error("❌ Error:", error);
  }
  
  // Verify counts
  const bkpCount = await db.collection("student-database-backup").countDocuments();
  const origCount = await db.collection("student-database").countDocuments();
  console.log(`\nstudent-database-backup: ${bkpCount} docs`);
  console.log(`student-database: ${origCount} docs`);
  
  await client.close();
}
run().catch(console.error);
