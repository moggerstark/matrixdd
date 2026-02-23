
const DatabaseManager = require('./src/database/Database');

const db = new DatabaseManager();

console.log('🔄 Starting CR balance reverse migration...');
console.log('📊 Dividing all balances by 3.3333 to restore original amounts\n');

// Get all users with CR balances
const users = db.db.prepare('SELECT userId, guildId, credits FROM users WHERE credits > 0').all();

console.log(`👥 Found ${users.length} users with CR balances`);

let totalUpdated = 0;
let totalCRBefore = 0;
let totalCRAfter = 0;

for (const user of users) {
  const oldCR = user.credits;
  const newCR = oldCR / 3.3333333333333335; // Reverse the multiplication
  
  db.db.prepare('UPDATE users SET credits = ? WHERE userId = ? AND guildId = ?')
    .run(newCR, user.userId, user.guildId);
  
  totalCRBefore += oldCR;
  totalCRAfter += newCR;
  totalUpdated++;
  
  console.log(`✅ Updated user ${user.userId}: ${oldCR.toFixed(2)} CR → ${newCR.toFixed(2)} CR`);
}

console.log(`\n🎉 Reverse migration completed successfully!`);
console.log(`📊 Total users updated: ${totalUpdated}`);
console.log(`💰 Total CR before: ${totalCRBefore.toFixed(2)} CR`);
console.log(`💰 Total CR after: ${totalCRAfter.toFixed(2)} CR`);
console.log(`\n✨ Now with the 0.03 INR rate, 100 CR = 3 INR (instead of 10 INR)`);
