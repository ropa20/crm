import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';
dotenv.config();

async function run() {
  const uri = process.env.MONGODB_URI || "mongodb+srv://admin:admin@yastudy.mrdz2.mongodb.net/?retryWrites=true&w=majority&appName=yastudy";
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db('mydatabase');
  
  const names = ['student-database', 'student-database-new', 'student-database-backup'];
  for (const name of names) {
    const count = await db.collection(name).countDocuments();
    const sample = await db.collection(name).findOne();
    console.log(`\n--- ${name}: ${count} docs ---`);
    if (sample) console.log('Sample keys:', Object.keys(sample).join(', '));
  }
  await client.close();
}
run().catch(console.error);
