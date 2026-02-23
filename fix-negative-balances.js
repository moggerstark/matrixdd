
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

console.log('🔧 Fixing negative balance users...\n');

const dbDir = path.join(__dirname, 'databases');
const dbFiles = fs.readdirSync(dbDir).filter(f => f.endsWith('.db'));

let totalFixed = 0;

dbFiles.forEach(dbFile => {
  const dbPath = path.join(dbDir, dbFile);
  const db = new Database(dbPath);
  
  // Find users with negative balance
  const negativeUsers = db.prepare('SELECT userId, guildId, credits FROM users WHERE credits < 0').all();
  
  if (negativeUsers.length > 0) {
    console.log(`📊 Database: ${dbFile}`);
    console.log(`   Found ${negativeUsers.length} users with negative balance:\n`);
    
    negativeUsers.forEach(user => {
      console.log(`   ❌ User ID: ${user.userId} | Balance: ${user.credits.toFixed(2)} CR`);
      
      // Reset to 0
      db.prepare('UPDATE users SET credits = 0 WHERE userId = ? AND guildId = ?')
        .run(user.userId, user.guildId);
      
      console.log(`   ✅ Reset to 0.00 CR\n`);
      totalFixed++;
    });
  }
  
  db.close();
});

console.log(`\n✅ Fixed ${totalFixed} users across all databases`);
