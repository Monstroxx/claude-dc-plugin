# CloudUpload Plugin für Vencord/EquiCord

Ein Plugin, das automatisch große Dateien auf OneDrive hochlädt, wenn sie die Discord-Größenbeschränkung überschreiten, und einen formatierten Link in den Chat sendet.

## Features

- ✅ Automatische Erkennung von zu großen Dateien beim Upload
- ✅ OneDrive OAuth2 Authentifizierung
- ✅ Automatisches Hochladen auf OneDrive
- ✅ Erstellen von teilbaren Links
- ✅ Formatierte Nachrichten im Chat
- ✅ Konfigurierbare Einstellungen

## Installation

### Für Vencord (src/userplugins)

1. Kopiere `index.tsx` in deinen `src/userplugins` Ordner
2. Benenne den Ordner zu `CloudUpload` um oder erstelle einen Ordner `CloudUpload` und kopiere die Datei als `index.tsx` hinein
3. Baue Vencord neu

### Für EquiCord (src/userplugins)

1. Kopiere `index.tsx` in deinen EquiCord `src/userplugins` Ordner:
   - **Windows**: `Equicord\src\userplugins\CloudUpload.tsx`
   - **macOS**: `~/Library/Application Support/Equicord/src/userplugins/CloudUpload.tsx`
   - **Linux**: `~/.config/Equicord/src/userplugins/CloudUpload.tsx`
2. Baue EquiCord neu mit `npm run build` oder `pnpm build`

## Konfiguration

### 1. Microsoft Azure App erstellen

1. Gehe zu [Azure App registrations](https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade)
2. Klicke auf "New registration"
3. **Name**: "Discord Cloud Upload" (oder ein anderer Name)
4. **Redirect URI**: `https://login.microsoftonline.com/common/oauth2/nativeclient`
5. Klicke "Register"

### 2. Client Secret erstellen

1. In deiner App, gehe zu "Certificates & secrets"
2. Klicke "New client secret"
3. **Beschreibung**: "Discord Plugin Secret"
4. **Expires**: 24 months (oder nach Bedarf)
5. **Kopiere den Secret Value** (wird nur einmal angezeigt!)

### 3. API Berechtigungen hinzufügen

1. Gehe zu "API permissions"
2. Klicke "Add a permission"
3. Wähle "Microsoft Graph" → "Delegated permissions"
4. Suche und wähle **"Files.ReadWrite"**
5. Klicke "Add permissions"
6. Optional: Klicke "Grant admin consent" (wenn verfügbar)

### 4. Plugin konfigurieren

1. Öffne Discord mit Vencord/EquiCord
2. Gehe zu Einstellungen → Plugins → CloudUpload
3. Füge deine **Client ID** und **Client Secret** ein
4. Klicke auf "Authenticate with OneDrive"
5. Folge dem OAuth2-Flow im Browser
6. Kopiere den Authorization Code aus der URL und füge ihn ins Prompt-Feld ein

## Einstellungen

| Einstellung | Beschreibung | Standard |
|-------------|--------------|----------|
| **Max File Size** | Maximale Dateigröße in MB vor Cloud-Upload | 8 MB |
| **OneDrive Client ID** | Deine Azure App Client ID | - |
| **OneDrive Client Secret** | Dein Azure App Client Secret | - |
| **Share by Default** | Automatisch teilbare Links erstellen | ✅ |
| **Custom Message** | Nachrichtenvorlage für hochgeladene Dateien | `📁 **{filename}** ({size}) uploaded to OneDrive\n🔗 {link}` |

### Platzhalter für Custom Message

- `{filename}`: Name der Datei
- `{size}`: Formatierte Dateigröße (z.B. "15.2 MB")
- `{link}`: OneDrive Share-Link

## Verwendung

1. Ziehe eine große Datei in den Discord-Chat (über der konfigurierten Größe)
2. Das Plugin erkennt automatisch die zu große Datei
3. Die Datei wird zu OneDrive hochgeladen
4. Ein formatierter Link wird im Chat gesendet
5. Die ursprüngliche Datei wird aus dem Discord-Upload entfernt

## Beispiel-Output

```
📁 **presentation.pptx** (23.4 MB) uploaded to OneDrive
🔗 https://1drv.ms/p/s!AbCdEfGhIjKlMnOpQrStUvWxYz
```

## Fehlerbehandlung

- **"OneDrive not authenticated"**: Konfiguriere Client ID/Secret und authentifiziere dich
- **"Failed to upload to OneDrive"**: Überprüfe deine Internetverbindung und OneDrive-Berechtigungen
- **"Token expired"**: Das Plugin versucht automatisch, das Access Token zu erneuern
- **"No refresh token available"**: Du musst dich erneut authentifizieren

## Sicherheit

- **Client Secret**: Wird lokal in den Discord-Einstellungen gespeichert
- **Access Tokens**: Werden automatisch erneuert und lokal gespeichert
- **Dateien**: Werden in deinem persönlichen OneDrive-Ordner gespeichert
- **Links**: Sind öffentlich teilbar (anonymous access) wenn "Share by Default" aktiviert ist

## Unterstützte Dateiformate

Das Plugin funktioniert mit allen Dateiformaten. Häufige Anwendungsfälle:

- **Videos**: .mp4, .mov, .avi, .mkv
- **Audio**: .wav, .flac, .mp3
- **Archive**: .zip, .rar, .7z
- **Dokumente**: .pdf, .docx, .pptx
- **Bilder**: Hochauflösende .png, .jpg, .tiff
- **Entwicklung**: .zip Projekte, .exe Builds

## Limitierungen

- OneDrive kostenlos: 5GB Speicher
- OneDrive Business: Je nach Plan
- Maximale Dateigröße: 250GB (OneDrive Limit)
- Upload-Geschwindigkeit: Abhängig von der Internetverbindung

## Entwicklung

Das Plugin basiert auf:

- **Vencord Plugin API**: Flux events, Settings, webpack modules
- **Microsoft Graph API**: OneDrive file upload und sharing
- **OAuth2 Flow**: Sichere Authentifizierung

## Troubleshooting

### Plugin lädt nicht

1. Überprüfe, dass die Datei im richtigen Ordner ist
2. Stelle sicher, dass Vencord/EquiCord neu gebaut wurde
3. Überprüfe die Konsole auf JavaScript-Fehler

### Authentifizierung schlägt fehl

1. Überprüfe Client ID und Secret
2. Stelle sicher, dass die Redirect URI korrekt ist
3. Überprüfe die API-Berechtigungen in Azure

### Upload schlägt fehl

1. Überprüfe die Internetverbindung
2. Stelle sicher, dass genügend OneDrive-Speicher verfügbar ist
3. Überprüfe, ob das Access Token gültig ist

## Support

Für Fragen und Support:

1. Überprüfe die FAQ oben
2. Erstelle ein Issue im Repository
3. Frage im Vencord/EquiCord Discord Server

## Lizenz

MIT License - Siehe LICENSE Datei für Details.