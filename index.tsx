import definePlugin, { OptionType } from "@utils/types";
import { Settings } from "@api/Settings";
import { showToast, Toasts } from "@webpack/common";
import { findByPropsLazy } from "@webpack";

const UploadModule = findByPropsLazy("upload", "instantBatchUpload");

interface OneDriveConfig {
    accessToken?: string;
    refreshToken?: string;
    clientId?: string;
    clientSecret?: string;
    isAuthenticated: boolean;
}

export default definePlugin({
    name: "CloudUpload",
    description: "Automatically uploads large files to OneDrive instead of Discord",
    authors: [{
        name: "YourName",
        id: 0n
    }],
    
    settings: {
        maxFileSize: {
            type: OptionType.NUMBER,
            description: "Maximum file size in MB before uploading to cloud (Discord limit is 25MB for Nitro, 10MB for free)",
            default: 8,
            onChange: (value: number) => {
                if (value > 25) {
                    showToast("Warning: Discord Nitro limit is 25MB", Toasts.Type.WARNING);
                }
            }
        },
        oneDriveClientId: {
            type: OptionType.STRING,
            description: "OneDrive Application Client ID",
            default: "",
            placeholder: "Enter your OneDrive Client ID"
        },
        oneDriveClientSecret: {
            type: OptionType.STRING,
            description: "OneDrive Application Client Secret",
            default: "",
            placeholder: "Enter your OneDrive Client Secret"
        },
        shareByDefault: {
            type: OptionType.BOOLEAN,
            description: "Automatically create shareable links",
            default: true
        },
        customMessage: {
            type: OptionType.STRING,
            description: "Custom message template for uploaded files",
            default: "📁 **{filename}** ({size}) uploaded to OneDrive\n🔗 {link}",
            placeholder: "Use {filename}, {size}, {link} as placeholders"
        }
    },

    flux: {
        UPLOAD_START: this.onUploadStart.bind(this),
        UPLOAD_PROGRESS: this.onUploadProgress.bind(this),
    },

    async onUploadStart(data: any) {
        const files = data.files;
        const channelId = data.channelId;
        const maxSize = Settings.plugins.CloudUpload.maxFileSize * 1024 * 1024;

        for (const file of files) {
            if (file.size > maxSize) {
                try {
                    await this.handleLargeFile(file, channelId);
                    // Remove the file from the original upload
                    const index = files.indexOf(file);
                    if (index > -1) {
                        files.splice(index, 1);
                    }
                } catch (error) {
                    console.error("CloudUpload: Failed to upload file", error);
                    showToast(`Failed to upload ${file.name} to OneDrive: ${error.message}`, Toasts.Type.FAILURE);
                }
            }
        }
    },

    onUploadProgress(data: any) {
        // Handle progress updates if needed
    },

    async handleLargeFile(file: File, channelId: string) {
        const config = this.getOneDriveConfig();
        
        if (!config.isAuthenticated) {
            throw new Error("OneDrive not authenticated. Please configure in plugin settings.");
        }

        showToast(`Uploading ${file.name} to OneDrive...`, Toasts.Type.MESSAGE);
        
        const uploadedFile = await this.uploadToOneDrive(file, config);
        const shareLink = Settings.plugins.CloudUpload.shareByDefault 
            ? await this.createShareLink(uploadedFile.id, config)
            : uploadedFile.webUrl;

        await this.sendFormattedMessage(file, shareLink, channelId);
        
        showToast(`${file.name} uploaded successfully!`, Toasts.Type.SUCCESS);
    },

    async uploadToOneDrive(file: File, config: OneDriveConfig) {
        const uploadUrl = `https://graph.microsoft.com/v1.0/me/drive/root:/${file.name}:/content`;
        
        const response = await fetch(uploadUrl, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${config.accessToken}`,
                'Content-Type': 'application/octet-stream',
            },
            body: file
        });

        if (!response.ok) {
            if (response.status === 401) {
                await this.refreshAccessToken(config);
                return this.uploadToOneDrive(file, config);
            }
            throw new Error(`OneDrive upload failed: ${response.statusText}`);
        }

        return await response.json();
    },

    async createShareLink(fileId: string, config: OneDriveConfig) {
        const response = await fetch(`https://graph.microsoft.com/v1.0/me/drive/items/${fileId}/createLink`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${config.accessToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                type: 'view',
                scope: 'anonymous'
            })
        });

        if (!response.ok) {
            throw new Error(`Failed to create share link: ${response.statusText}`);
        }

        const result = await response.json();
        return result.link.webUrl;
    },

    async sendFormattedMessage(file: File, link: string, channelId: string) {
        const MessageActions = findByPropsLazy("sendMessage");
        const template = Settings.plugins.CloudUpload.customMessage;
        const fileSize = this.formatFileSize(file.size);
        
        const message = template
            .replace('{filename}', file.name)
            .replace('{size}', fileSize)
            .replace('{link}', link);

        MessageActions.sendMessage(channelId, {
            content: message,
            tts: false,
            invalidEmojis: [],
            validNonShortcutEmojis: []
        });
    },

    formatFileSize(bytes: number): string {
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        if (bytes === 0) return '0 Bytes';
        const i = Math.floor(Math.log(bytes) / Math.log(1024));
        return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
    },

    getOneDriveConfig(): OneDriveConfig {
        const settings = Settings.plugins.CloudUpload;
        return {
            clientId: settings.oneDriveClientId,
            clientSecret: settings.oneDriveClientSecret,
            accessToken: settings.oneDriveAccessToken,
            refreshToken: settings.oneDriveRefreshToken,
            isAuthenticated: !!(settings.oneDriveAccessToken && settings.oneDriveClientId)
        };
    },

    async refreshAccessToken(config: OneDriveConfig) {
        if (!config.refreshToken) {
            throw new Error("No refresh token available. Please re-authenticate.");
        }

        const response = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                client_id: config.clientId!,
                client_secret: config.clientSecret!,
                refresh_token: config.refreshToken,
                grant_type: 'refresh_token',
                scope: 'https://graph.microsoft.com/Files.ReadWrite'
            })
        });

        if (!response.ok) {
            throw new Error("Failed to refresh access token");
        }

        const tokens = await response.json();
        Settings.plugins.CloudUpload.oneDriveAccessToken = tokens.access_token;
        Settings.plugins.CloudUpload.oneDriveRefreshToken = tokens.refresh_token;
    },

    settingsAboutComponent() {
        return (
            <>
                <h3>OneDrive Authentication</h3>
                <p>To use this plugin, you need to create a Microsoft Azure application and get the Client ID and Secret.</p>
                <ol>
                    <li>Go to <a href="https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade" target="_blank">Azure App registrations</a></li>
                    <li>Click "New registration"</li>
                    <li>Name: "Discord Cloud Upload"</li>
                    <li>Redirect URI: "https://login.microsoftonline.com/common/oauth2/nativeclient"</li>
                    <li>Copy the Client ID to the settings</li>
                    <li>Go to "Certificates & secrets" → "New client secret"</li>
                    <li>Copy the secret value to the settings</li>
                    <li>Go to "API permissions" → "Add a permission" → "Microsoft Graph" → "Delegated permissions"</li>
                    <li>Add "Files.ReadWrite" permission</li>
                    <li>Click "Authenticate with OneDrive" below after configuring</li>
                </ol>
                <button onClick={this.authenticateOneDrive.bind(this)}>
                    Authenticate with OneDrive
                </button>
            </>
        );
    },

    async authenticateOneDrive() {
        const config = this.getOneDriveConfig();
        
        if (!config.clientId || !config.clientSecret) {
            showToast("Please configure Client ID and Secret first", Toasts.Type.FAILURE);
            return;
        }

        const authUrl = `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?` +
            `client_id=${config.clientId}&` +
            `response_type=code&` +
            `redirect_uri=https://login.microsoftonline.com/common/oauth2/nativeclient&` +
            `scope=https://graph.microsoft.com/Files.ReadWrite&` +
            `response_mode=query`;

        window.open(authUrl, '_blank');
        
        const code = prompt("Please paste the authorization code from the URL after authentication:");
        if (!code) {
            showToast("Authentication cancelled", Toasts.Type.MESSAGE);
            return;
        }

        try {
            await this.exchangeCodeForTokens(code, config);
            showToast("OneDrive authentication successful!", Toasts.Type.SUCCESS);
        } catch (error) {
            showToast(`Authentication failed: ${error.message}`, Toasts.Type.FAILURE);
        }
    },

    async exchangeCodeForTokens(code: string, config: OneDriveConfig) {
        const response = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                client_id: config.clientId!,
                client_secret: config.clientSecret!,
                code: code,
                grant_type: 'authorization_code',
                redirect_uri: 'https://login.microsoftonline.com/common/oauth2/nativeclient',
                scope: 'https://graph.microsoft.com/Files.ReadWrite'
            })
        });

        if (!response.ok) {
            throw new Error(`Token exchange failed: ${response.statusText}`);
        }

        const tokens = await response.json();
        Settings.plugins.CloudUpload.oneDriveAccessToken = tokens.access_token;
        Settings.plugins.CloudUpload.oneDriveRefreshToken = tokens.refresh_token;
    }
});