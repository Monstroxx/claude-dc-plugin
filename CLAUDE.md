# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Vencord/EquiCord Discord client modification plugin that automatically uploads large files to OneDrive when they exceed Discord's size limits. The plugin intercepts file uploads via Discord's Flux events, uploads oversized files to OneDrive using Microsoft Graph API, and posts formatted share links back to the chat.

## Architecture

### Core Components

- **Plugin Definition**: `index.tsx` contains the main plugin using Vencord's `definePlugin` pattern
- **Flux Event System**: Hooks into Discord's `UPLOAD_START` and `UPLOAD_PROGRESS` events to intercept file uploads
- **Settings Integration**: Uses Vencord's Settings API with `OptionType` for configuration UI
- **OAuth2 Flow**: Implements Microsoft Graph API authentication with token refresh
- **File Processing Pipeline**: Detects oversized files → uploads to OneDrive → creates share links → posts formatted messages

### Key Dependencies

- **Vencord APIs**: `@utils/types`, `@api/Settings`, `@webpack/common` for Discord integration
- **Microsoft Graph API**: OneDrive file upload and sharing endpoints
- **Discord Webpack Modules**: `findByPropsLazy` for accessing Discord's internal upload systems

## Installation Process

The plugin must be placed in the `src/userplugins` directory of either:
- Vencord: `src/userplugins/CloudUpload/index.tsx` 
- EquiCord: Platform-specific paths (Windows: `Equicord\src\userplugins\`, Linux: `~/.config/Equicord/src/userplugins/`)

After placement, the client must be rebuilt with `npm run build` or `pnpm build`.

## Configuration Requirements

### Azure App Registration

The plugin requires a Microsoft Azure application with:
- Redirect URI: `https://login.microsoftonline.com/common/oauth2/nativeclient`
- API permissions: `Files.ReadWrite` (Microsoft Graph, Delegated)
- Client Secret generated and copied

### Plugin Settings

Critical settings that must be configured:
- `oneDriveClientId`: Azure app Client ID
- `oneDriveClientSecret`: Azure app Client Secret  
- `maxFileSize`: Threshold in MB for cloud upload (default: 8MB)
- `customMessage`: Template for chat messages with placeholders `{filename}`, `{size}`, `{link}`

## Authentication Flow

1. User configures Client ID/Secret in plugin settings
2. User clicks "Authenticate with OneDrive" in settings UI
3. OAuth2 authorization URL opens in browser
4. User manually copies authorization code from redirect URL
5. Plugin exchanges code for access/refresh tokens via Microsoft Graph
6. Tokens stored in Discord settings, automatically refreshed when expired

## File Upload Flow

1. Discord's `UPLOAD_START` event is intercepted
2. Plugin checks each file against `maxFileSize` setting
3. Oversized files are uploaded to OneDrive using Microsoft Graph API
4. Share links are created if `shareByDefault` is enabled
5. Formatted message is posted to chat using Discord's `sendMessage`
6. Original oversized file is removed from Discord's upload queue

## Development Notes

- Plugin follows Vencord's standard plugin structure with `definePlugin`
- Uses TypeScript with Discord's webpack module system
- Error handling includes token refresh logic and user-facing toast notifications
- Settings UI includes custom component with authentication button
- All API calls use modern fetch() with proper error handling