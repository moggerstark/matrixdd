
# Discord Economy Bot

A professional Discord economy bot with canvas graphics and credit system.

## Features

- 💰 Credit system (messages, voice chat, invites)
- 🎨 High-quality canvas wallet graphics
- 📊 User statistics tracking
- 🗄️ SQLite database
- 🎯 Prefix commands (!cr, !setmsgchannel)

## Credit Rates

- Messages: 0.2 CR per message (60s cooldown)
- Voice Chat: 0.6 CR per minute
- Invites: 4 CR per invite

## Setup

1. Add your bot token to Secrets (Environment Variables):
   - Open the Secrets tool (🔒 icon in the left sidebar)
   - Add a new secret with key: `DISCORD_BOT_TOKEN`
   - Paste your bot token as the value
2. Run the bot with the Run button
3. Invite the bot to your server with these permissions:
   - Read Messages/View Channels
   - Send Messages
   - Attach Files
   - Read Message History
   - View Server Insights (for invite tracking - no admin needed!)

## Commands

- `!cr` - View your wallet and stats
- `!setmsgchannel [#channel]` - Set the economy message channel (Admin only)

## Support

For issues or questions, check the bot logs in the console.
