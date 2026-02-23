
// Start both Discord bot and web server with auto-restart
const fs = require('fs');

console.log('🚀 Starting Discord Bot & Web Dashboard...\n');

let isRestarting = false;

function startBot() {
  try {
    // Clear require cache to reload modules
    Object.keys(require.cache).forEach(key => {
      if (key.includes('index.js') || key.includes('/src/')) {
        delete require.cache[key];
      }
    });

    const app = require('./index.js');
    
    console.log('✅ Bot and dashboard started successfully');
    
    // Monitor for crashes
    process.on('uncaughtException', (error) => {
      console.error('❌ Uncaught Exception:', error);
      if (!isRestarting) {
        console.log('🔄 Attempting auto-restart in 5 seconds...');
        isRestarting = true;
        setTimeout(() => {
          isRestarting = false;
          startBot();
        }, 5000);
      }
    });

    process.on('unhandledRejection', (error) => {
      console.error('❌ Unhandled Rejection:', error);
      // Don't restart for promise rejections, just log
    });

  } catch (error) {
    console.error('❌ Failed to start bot:', error);
    if (!isRestarting) {
      console.log('🔄 Retrying in 10 seconds...');
      isRestarting = true;
      setTimeout(() => {
        isRestarting = false;
        startBot();
      }, 10000);
    }
  }
}

// Initial start
startBot();

// Keep process alive
setInterval(() => {
  console.log(`✅ Bot still running - ${new Date().toLocaleTimeString()}`);
}, 60000); // Log every minute

// Prevent exit
process.stdin.resume();
