# 🎵 Spotify Playlist Importer

A Node.js application to import Spotify playlists from CSV files exported from Spotify or other sources. This tool automatically creates playlists in your Spotify account and adds all tracks using their Spotify URIs.

## 📋 Features

- ✅ Import multiple playlists at once from CSV files
- ✅ Automatically creates playlists in your Spotify account
- ✅ Uses Spotify track URIs for accurate track matching
- ✅ Handles batch uploads (100 tracks at a time)
- ✅ Provides detailed progress logs
- ✅ Shows success/failure statistics for each playlist
- ✅ Rate limiting to avoid API throttling

## 🚀 Prerequisites

- Node.js (v14 or higher)
- A Spotify account
- Spotify Developer App credentials

## 📦 Installation

1. **Clone or download this repository**

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up Spotify Developer App**

   a. Go to [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
   
   b. Click "Create an App"
   
   c. Fill in the app details:
      - App name: `Spotify Playlist Importer` (or any name)
      - App description: `Import playlists from CSV files`
      - Redirect URI: `http://127.0.0.1:8888/callback`
   
   d. Copy your **Client ID** and **Client Secret**

4. **Create `.env` file**

   Create a `.env` file in the root directory with your credentials:
   
   ```env
   SPOTIFY_CLIENT_ID=your_client_id_here
   SPOTIFY_CLIENT_SECRET=your_client_secret_here
   SPOTIFY_REDIRECT_URI=http://127.0.0.1:8888/callback
   ```

## 📁 Project Structure

```
spotify-import/
├── node_modules/
├── playlists/              # Put your CSV files here
│   ├── My_Playlist.csv
│   ├── Favorites.csv
│   └── ...
├── .env                    # Your Spotify credentials
├── import.js               # Main application
├── package.json
└── README.md
```

## 📄 CSV File Format

Your CSV files should have the following format with headers:

```csv
Track URI,Track Name,Album Name,Artist Name(s),Release Date,Duration (ms),Popularity,Explicit,Added By,Added At,Genres,Record Label,Danceability,Energy,Key,Loudness,Mode,Speechiness,Acousticness,Instrumentalness,Liveness,Valence,Tempo,Time Signature
spotify:track:7yXetiFcBgLyI6vLI0kk2p,Chhore NCR Aale,Hustle 2.0,Paradox;MC SQUARE,2020-01-01,202001,0,FALSE,userid,2022-11-08T13:19:25Z,hindi hip hop,Label,0.805,0.667,9,-7.447,1,0.242,0.041,0,0.0311,0.414,80.052,4
spotify:track:0Nbn2XgyuMjxg3llapjLJZ,GHATOTKACH,GHATOTKACH,Paradox;PINNOCIO,2020-01-01,84985,14,TRUE,userid,2022-11-08T13:21:34Z,desi hip hop,Label,0.686,0.727,8,-8.139,1,0.486,0.19,0.0000046,0.0961,0.358,144.338,4
```

**Required columns:**
- **Column 0**: `Track URI` - Spotify track URI (format: `spotify:track:xxxxx`)
- **Column 1**: `Track Name` - Name of the track
- **Column 3**: `Artist Name(s)` - Artist names (used for logging only)

**Note:** Other columns are optional and only used for display purposes.

### How to Export Playlists from Spotify

You can export your Spotify playlists using tools like:
- [Exportify](https://exportify.net/) - Web-based tool
- [Spotify Playlist Exporter Chrome Extension](https://chrome.google.com/webstore)
- Or use Spotify's API to export your playlists

## 🎯 Usage

1. **Place your CSV files in the `playlists` folder**
   ```
   playlists/
   ├── Rock_Classics.csv
   ├── Chill_Vibes.csv
   └── Workout_Mix.csv
   ```

2. **Start the application**
   ```bash
   npm start
   ```
   Or directly:
   ```bash
   node import.js
   ```

3. **Open the login URL**
   
   The console will display:
   ```
   🎵 Spotify Playlist Importer
   Open http://127.0.0.1:8888/login to start
   ```
   
   Open this URL in your browser.

4. **Authorize the app**
   
   You'll be redirected to Spotify to grant permissions. After authorization, you'll see:
   ```
   Authorization successful!
   Click here to import playlists from CSV files
   ```

5. **Import playlists**
   
   Click the link to start importing. The application will:
   - Read all CSV files from the `playlists` folder
   - Create a new playlist for each CSV file
   - Add all tracks to the respective playlists
   - Display results in the browser and console

6. **View results**
   
   The browser will show:
   - ✅ Number of tracks successfully added
   - ❌ Number of tracks that failed
   - 🔗 Link to open each playlist in Spotify

## 📊 Console Output Example

```
🎵 Starting playlist import from CSV files...

Looking for CSV files in: C:\Users\username\spotify-import\playlists
All files found: Rock_Classics.csv, Chill_Vibes.csv
Found 2 CSV file(s): Rock_Classics.csv, Chill_Vibes.csv

📁 Processing: Rock_Classics.csv
   Playlist name will be: "Rock Classics"
   Reading file: C:\Users\username\spotify-import\playlists\Rock_Classics.csv
   Header detected: true
   Processing 50 track lines
   Creating playlist: "Rock Classics"
   ✅ Playlist created: https://open.spotify.com/playlist/xxxxx
   ✅ 1/50: Added "Bohemian Rhapsody" by Queen
   ✅ 2/50: Added "Stairway to Heaven" by Led Zeppelin
   ...
   
   📊 Results for "Rock Classics":
      ✅ Successfully added: 48 tracks
      ❌ Failed to find: 2 tracks
```

## ⚙️ Configuration

### Port Configuration
Default port is `8888`. To change it, modify the `port` variable in `import.js`:
```javascript
const port = 3000; // Change to your preferred port
```

### Rate Limiting
The application includes a 50ms delay between track additions to avoid API rate limits. You can adjust this in `import.js`:
```javascript
await new Promise(resolve => setTimeout(resolve, 50)); // Change delay here
```

### Batch Size
Tracks are added in batches of 100 (Spotify API limit). This is handled automatically.

## 🐛 Troubleshooting

### "No CSV files found"
- Ensure CSV files are in the `playlists` folder
- Check that files have `.csv` extension
- Verify the folder path is correct

### "Missing required field: name"
- Check that your CSV filename is not empty
- Avoid using only special characters in filenames
- The playlist name is derived from the CSV filename

### "Invalid URI"
- Ensure the first column contains valid Spotify URIs
- Format should be: `spotify:track:xxxxxxxxxxxxx`
- Check for empty or malformed URIs in your CSV

### "Authorization failed"
- Verify your Client ID and Client