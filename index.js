ks failed for ${cleanIP}: ${lastError} - BLOCKING`);
    return res.json({ 
      success: false, 
      error: 'vpn_detected',
      message: 'Could not verify your connection. Please try again later.'
    });
  }
  
  console.log(`[VPN-CHECK] IP ${cleanIP} passed VPN check`);
  
  try {
    const result = inrDb.verifyUser(token, cleanIP, userAgent);
    
    if (!result.success) {
      if (result.error === 'alt_detected') {
        console.log(`🚫 [VERIFY-API] Alt detected for IP ${cleanIP} | Alt users: ${result.altUserIds?.join(', ')}`);
        return res.json({
          success: false,
          error: 'alt_detected',
          message: 'Alt account detected! Your account and linked accounts have been banned from withdrawals.'
        });
      }
      
      if (result.error === 'banned') {
        return res.json({
          success: false,
          error: 'banned',
          message: 'You are banned from withdrawals',
          reason: result.reason
        });
      }
      
      if (result.error === 'already_used') {
        return res.json({
          success: false,
          error: 'already_used',
          message: 'This verification link has already been used. Please request a new one.'
        });
      }
      
      return res.json({
        success: false,
        message: result.error || 'Verification failed'
      });
    }
    
    console.log(`✅ [VERIFY-API] Verification successful | User: ${result.userId} | IP: ${cleanIP}`);
    
    return res.json({
      success: true,
      message: 'Verification successful! You can now complete your withdrawal in Discord.',
      userId: result.userId,
      guildId: result.guildId
    });
  } catch (error) {
    console.error('[VERIFY-API] Verification error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// API endpoint for verification
app.post('/verify/complete', express.json(), (req, res) => {
  const { token } = req.body;
  
  if (!token) {
    return res.json({ success: false, message: 'No token provided' });
  }
  
  const inrDb = client.inrDatabase;
  if (!inrDb) {
    return res.json({ success: false, message: 'INR system not initialized' });
  }
  
  const tokenData = inrDb.verifyToken(token);
  if (!tokenData) {
    return res.json({ success: false, message: 'Invalid or expired token' });
  }
  
  const clientIP = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || 
                   req.headers['x-real-ip'] || 
                   req.connection?.remoteAddress || 
                   req.socket?.remoteAddress ||
                   'unknown';
  
  const cleanIP = clientIP.replace('::ffff:', '');
  
  console.log(`[VERIFY] Token verification attempt | User: ${tokenData.userId} | Guild: ${tokenData.guildId} | IP: ${cleanIP}`);
  
  const ipAltCheck = inrDb.checkIPAlt(tokenData.userId, tokenData.guildId, cleanIP);
  
  if (ipAltCheck.isAlt) {
    console.log(`⚠️ [ALT-WARNING] IP match detected (NAT/shared network possible) | User ${tokenData.userId} shares IP ${cleanIP} with users: ${ipAltCheck.altUserIds.join(', ')}`);
  }
  
  const completionResult = inrDb.completeVerification(token, cleanIP);
  
  if (completionResult.alreadyUsed) {
    return res.json({ 
      success: false, 
      message: 'This verification link has already been used. Please request a new one.'
    });
  }
  
  if (!completionResult.success) {
    return res.json({ 
      success: false, 
      message: 'Verification failed. Please try again.'
    });
  }
  
  inrDb.storeIP(tokenData.userId, tokenData.guildId, cleanIP);
  
  console.log(`✅ [VERIFY] Verification successful | User: ${tokenData.userId} | IP: ${cleanIP}${ipAltCheck.isAlt ? ' (IP shared with other users - logged only)' : ''}`);
  
  return res.json({ 
    success: true, 
    message: 'Verification successful',
    userId: tokenData.userId,
    guildId: tokenData.guildId
  });
});

// API endpoint for external verification server callback
app.post('/api/verification/complete', express.json(), (req, res) => {
  const { token, ipAddress } = req.body;
  
  if (!token) {
    return res.json({ success: false, message: 'No token provided' });
  }
  
  const inrDb = client.inrDatabase;
  if (!inrDb) {
    return res.json({ success: false, message: 'INR system not initialized' });
  }
  
  const tokenData = inrDb.verifyToken(token);
  if (!tokenData) {
    return res.json({ success: false, message: 'Invalid or expired token' });
  }
  
  const cleanIP = (ipAddress || 'unknown').replace('::ffff:', '');
  
  console.log(`[VERIFY-API] External verification | User: ${tokenData.userId} | Guild: ${tokenData.guildId} | IP: ${cleanIP}`);
  
  const ipAltCheck = inrDb.checkIPAlt(tokenData.userId, tokenData.guildId, cleanIP);
  
  if (ipAltCheck.isAlt) {
    console.log(`⚠️ [ALT-WARNING] IP match detected (NAT/shared network possible) | User ${tokenData.userId} shares IP ${cleanIP} with users: ${ipAltCheck.altUserIds.join(', ')}`);
  }
  
  const completionResult = inrDb.completeVerification(token, cleanIP);
  
  if (completionResult.alreadyUsed) {
    return res.json({ 
      success: false, 
      message: 'This verification link has already been used. Please request a new one.'
    });
  }
  
  if (!completionResult.success) {
    return res.json({ 
      success: false, 
      message: 'Verification failed. Please try again.'
    });
  }
  
  inrDb.storeIP(tokenData.userId, tokenData.guildId, cleanIP);
  
  console.log(`✅ [VERIFY-API] Verification successful | User: ${tokenData.userId} | IP: ${cleanIP}${ipAltCheck.isAlt ? ' (IP shared with other users - logged only)' : ''}`);
  
  return res.json({ 
    success: true, 
    message: 'Verification successful! You can now complete your withdrawal in Discord.',
    userId: tokenData.userId,
    guildId: tokenData.guildId
  });
});

// ===== START BOTH BOT AND SERVER =====
if (!BOT_TOKEN) {
  console.error('❌ DISCORD_BOT_TOKEN environment variable is not set!');
  console.error('Please add your bot token to Secrets.');
  process.exit(1);
}

// Run initial negative balance check on startup
setTimeout(() => {
  try {
    console.log('🔍 Running initial negative balance check...');
    const dbDir = path.join(__dirname, 'databases');
    if (fs.existsSync(dbDir)) {
      const dbFiles = fs.readdirSync(dbDir).filter(f => f.endsWith('.db'));
      let totalFixed = 0;

      dbFiles.forEach(dbFile => {
        const guildId = dbFile.replace('economy_', '').replace('.db', '');
        const db = client.getGuildDatabase(guildId);
        const fixed = db.fixNegativeBalances();
        totalFixed += fixed;
      });

      if (totalFixed > 0) {
        console.log(`✅ Initial check: Fixed ${totalFixed} negative balance(s)`);
      } else {
        console.log('✅ Initial check: No negative balances found');
      }
    }
  } catch (error) {
    console.error('Error in initial negative balance check:', error);
  }
}, 5000); // Run 5 seconds after startup

// EXPLOIT PREVENTION: Auto-cleanup stale Mines games every 2 minutes
setInterval(() => {
  const minesCommand = client.commands.get('mines');
  if (minesCommand && minesCommand.activeGames) {
    const now = Date.now();
    const staleGames = [];

    minesCommand.activeGames.forEach((gameState, gameKey) => {
      const gameAge = now - gameState.timestamp;
      if (gameAge > 5 * 60 * 1000) { // 5 minutes
        staleGames.push(gameKey);
      }
    });

    staleGames.forEach(gameKey => {
      minesCommand.activeGames.delete(gameKey);
      console.log(`🧹 Auto-cleaned stale Mines game: ${gameKey}`);
    });

    if (staleGames.length > 0) {
      console.log(`🧹 Cleaned up ${staleGames.length} stale Mines game(s)`);
    }
  }
}, 2 * 60 * 1000); // Every 2 minutes

// Start Express server
app.listen(PORT, HOST, () => {
  console.log(`🌐 Web dashboard running on http://${HOST}:${PORT}`);
  if (PUBLIC_DOMAIN) {
    console.log(`🌍 Public URL: http://${PUBLIC_DOMAIN}`);
  }
});

// Login to Discord
client.login(BOT_TOKEN);

// Graceful shutdown handlers to ensure data is saved
process.on('SIGINT', async () => {
  console.log('\n⚠️  Shutting down gracefully...');

  // Checkpoint all databases
  for (const [guildId, db] of client.databases.entries()) {
    try {
      db.checkpoint();
      console.log(`✅ Saved data for guild: ${guildId}`);
    } catch (error) {
      console.error(`❌ Error saving guild ${guildId}:`, error);
    }
  }

  console.log('✅ All data saved. Exiting...');
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n⚠️  Shutting down gracefully...');

  // Checkpoint all databases
  for (const [guildId, db] of client.databases.entries()) {
    try {
      db.checkpoint();
      console.log(`✅ Saved data for guild: ${guildId}`);
    } catch (error) {
      console.error(`❌ Error saving guild ${guildId}:`, error);
    }
  }

  console.log('✅ All data saved. Exiting...');
  process.exit(0);
});

// Auto-checkpoint every 2 minutes (reduced from 5 for custom roles stability)
setInterval(() => {
  for (const [guildId, db] of client.databases.entries()) {
    try {
      db.checkpoint();
      console.log(`💾 Auto-saved data for guild: ${guildId}`);
    } catch (error) {
      console.error(`❌ Auto-save error for guild ${guildId}:`, error);
    }
  }
}, 2 * 60 * 1000); // 2 minutes

// Additional checkpoint specifically for custom roles every 30 seconds
setInterval(() => {
  for (const [guildId, db] of client.databases.entries()) {
    try {
      const customRoles = db.getCustomRoles(guildId);
      if (customRoles && (customRoles.names.length > 0 || customRoles.reqrole)) {
        db.checkpoint();
        console.log(`💾 Custom roles checkpoint for guild: ${guildId}`);
      }
    } catch (error) {
      console.error(`❌ Custom roles checkpoint error for guild ${guildId}:`, error);
    }
  }
}, 30 * 1000); // 30 seconds

// Export client and server - MUST be at the end after server is initialized
module.exports = { client, app };