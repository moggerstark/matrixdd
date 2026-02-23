# Discord Economy Bot

## Overview

This project is a feature-rich Discord economy bot offering a virtual credit system, gambling games, role-based progression, and a comprehensive web dashboard. Its core purpose is to engage users through activity-based credit rewards, interactive casino-style games, and dynamic role management with salary payouts. The bot utilizes per-guild SQLite databases for data isolation and generates high-quality visual outputs using canvas graphics. The vision is to provide a robust, entertaining, and secure economy experience within Discord servers, fostering community engagement and offering a unique virtual currency system. Key capabilities include earning virtual currency via messages and voice chat, participating in provably fair games, progressing through a role system with automated promotions, and managing finances through an INR (virtual currency) wallet with withdrawal options. The bot also integrates advanced moderation, anti-nuke security, and an AI chat system.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Core Technologies
- **Runtime**: Node.js with discord.js v14
- **Database**: SQLite via `better-sqlite3` for per-guild data isolation
- **Graphics**: `@napi-rs/canvas` for generating visual elements
- **Web Server**: Express.js with Passport.js for Discord OAuth2

### Bot Architecture
- **Command System**: Dynamically loaded prefix-based commands
- **Event System**: Handles Discord.js events for various interactions
- **Multi-Guild Support**: Dedicated SQLite database per guild

### Economy System
- Virtual currency earned via messages, voice chat, and invites
- Provably fair casino games (coin flip, limbo, Mines)
- Daily/weekly/monthly claim systems and quest system
- INR Wallet with 24-hour reset cycle and withdrawal system via ATM-like interface
- Customizable earning rates and daily withdrawal limits per server
- INR admin role system for managing user limits and bans
- INR tip system with 40% tax rate and ₹30/day limit
- INR coinflip with ₹300/day bet limit (connected to wallet timer)
- `!inr` command shows all INR commands in organized embed
- **Shop System**: Premium Binance-inspired canvas UI with purchasable items
  - Global items: withdraw limit boost (+₹10), 2x spin multiplier, extra spin, daily/voice/msg boosts, tip tax reducer (40%→20%), lucky charm (+5% high reward chance)
  - Role shop: Admins can add/remove purchasable roles with `!addshoprole`, `!removeshoprole`, `!setroleprice`
  - Item types: permanent perks, consumables (quantity-based), timed boosts
  - Inventory system: `!inventory` to view purchased items and active perks
  - Effect integration: shop items affect spin rewards, withdrawal limits, and tip taxes

### Role Progression System
- Configurable message targets for role advancements
- Automatic role promotion with credit payouts
- Canvas-generated promotion announcements

### Web Dashboard
- Discord OAuth2 for user authentication
- Real-time balance and statistics display
- API endpoints for user data, deposits, and withdrawals

### AI Chat System
- Multi-language support with human-like personality and memory
- Roasting/banter mode and professional support in ticket channels
- Integrates with moderation and custom role assignment via natural language
- Multi-model fallback and anti-ping protection

### Security and Moderation
- **Antinuke System**: Module-based protection against various Discord events with granular whitelist and punishment options.
- **AutoMod System**: Modules for anti-invite, anti-link, anti-spam, and anti-swear with configurable punishments and strike system.
- **Security Features**: Atomic database transactions, withdrawal and daily win limits, rate limiting, and CR ban system.
- **Alt Account Detection**: System to prevent alt abuse during cashouts:
  - Account age check (minimum 2 days old)
  - Server membership check (minimum 1 hour)
  - LTC address tracking (bans only the user trying to use someone else's address)

### Advanced Features
- **Join-to-Create Voice Channels**: Users generate temporary voice channels with control panels for settings, privacy, and user management.
- **Ticket System**: Multi-category ticket panels, 2-ticket limit per user, support roles, transcript generation, and AI integration.
- **Welcomer System**: Customizable embed messages, auto-delete, auto-role assignments for humans and bots, and variable support.
- **Logging System**: Comprehensive logging for messages, members, channels, roles, voice activity, and moderation actions.
- **Moderation Commands**: Standard functionalities including ban, kick, mute/timeout, purge, lock/unlock, slowmode, and warn.
- **Voice Channel Commands**: Extensive commands for managing users in voice channels (mute, deafen, kick, move, pull, push).

### UI/UX
- Stake.com-inspired dark theme for canvas graphics
- Centralized UI configuration for emojis and colors for consistency
- Aesthetic AFK-style embeds for voice channel commands

## External Dependencies

### NPM Packages
- `discord.js`
- `better-sqlite3`
- `@napi-rs/canvas`
- `express`
- `express-session`
- `passport`
- `passport-discord`
- `axios`
- `dotenv`
- `ws`

### External Services
- **Discord API**: Core bot and OAuth2 functionality
- **Apirone API**: Litecoin deposit and withdrawal processing
- **CoinGecko API**: Real-time cryptocurrency price fetching
- **Giphy API**: Random GIF for embeds
- **Truth or Dare API**: For `!dare` and `!truth` commands

### Environment Variables
- `DISCORD_BOT_TOKEN`
- `DISCORD_CLIENT_ID`
- `DISCORD_CLIENT_SECRET`
- `SESSION_SECRET`
- `APIRONE_ACCOUNT`
- `APIRONE_TRANSFER_KEY`
- `CALLBACK_DOMAIN`
- `PORT`