import express from "express";
import SpotifyWebApi from "spotify-web-api-node";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = 8888;

// Initialize Spotify API
const spotifyApi = new SpotifyWebApi({
  clientId: process.env.SPOTIFY_CLIENT_ID,
  clientSecret: process.env.SPOTIFY_CLIENT_SECRET,
  redirectUri: process.env.SPOTIFY_REDIRECT_URI || `http://127.0.0.1:${port}/callback`,
});

const scopes = [
  "playlist-read-private",
  "playlist-read-collaborative",
  "playlist-modify-private",
  "playlist-modify-public",
  "user-library-read",
  "user-library-modify",
];

// Step 1: Redirect to Spotify login
app.get("/login", (req, res) => {
  const authorizeURL = spotifyApi.createAuthorizeURL(scopes, "some-state-key");
  console.log("Login at:", authorizeURL);
  res.redirect(authorizeURL);
});

// Step 2: Spotify callback
app.get("/callback", async (req, res) => {
  const { code } = req.query;

  try {
    const data = await spotifyApi.authorizationCodeGrant(code);
    const { access_token, refresh_token, expires_in } = data.body;

    spotifyApi.setAccessToken(access_token);
    spotifyApi.setRefreshToken(refresh_token);

    console.log("✅ Authorization successful!");
    console.log(`Token expires in ${expires_in / 60} minutes\n`);

    res.send(`
      <h1>Authorization successful!</h1>
      <p><a href="/import-playlists">Click here to import playlists from CSV files</a></p>
    `);
  } catch (err) {
    console.error("Error getting tokens:", err);
    res.status(400).send("Error getting tokens.");
  }
});

// Step 3: Import playlists from CSV files
app.get("/import-playlists", async (req, res) => {
  try {
    console.log("🎵 Starting playlist import from CSV files...\n");

    // Read all CSV files from playlists folder
    const playlistsDir = path.join(__dirname, 'playlists');
    console.log(`Looking for CSV files in: ${playlistsDir}`);
    
    const allFiles = fs.readdirSync(playlistsDir);
    console.log(`All files found: ${allFiles.join(', ')}`);
    
    const files = allFiles.filter(file => file.endsWith('.csv'));

    if (files.length === 0) {
      console.log("❌ No CSV files found in playlists folder");
      console.log(`Checked directory: ${playlistsDir}`);
      return res.send(`No CSV files found in: ${playlistsDir}`);
    }

    console.log(`Found ${files.length} CSV file(s): ${files.join(', ')}\n`);
    
    let results = [];

    for (const file of files) {
      console.log(`\n📁 Processing: ${file}`);
      let playlistName = path.basename(file, '.csv');
      
      // Sanitize playlist name - remove special characters that might cause issues
      playlistName = playlistName.trim();
      
      // If name is empty or only special chars, use a default
      if (!playlistName || playlistName.length === 0) {
        playlistName = `Playlist ${Date.now()}`;
      }
      
      console.log(`   Playlist name will be: "${playlistName}"`);
      
      // FIXED: Pass the full file path
      const fullPath = path.join(playlistsDir, file);
      const result = await importPlaylistFromCSV(fullPath, playlistName);
      results.push(result);
    }

    // Display results
    let html = "<h1>Import Complete!</h1>";
    results.forEach(result => {
      html += `<h2>${result.name}</h2>`;
      html += `<p>✅ Added: ${result.added} tracks</p>`;
      html += `<p>❌ Failed: ${result.failed} tracks</p>`;
      if (result.playlistUrl) {
        html += `<p><a href="${result.playlistUrl}" target="_blank">Open in Spotify</a></p>`;
      }
      html += "<hr>";
    });

    res.send(html);
  } catch (err) {
    console.error("Error importing playlists:", err);
    res.status(500).send(`Error importing playlists: ${err.message}`);
  }
});

// Function to parse CSV and create playlist
// FIXED: Now accepts full file path as parameter
async function importPlaylistFromCSV(filePath, playlistName) {
  console.log(`   Reading file: ${filePath}`);
  console.log(`   Playlist name received: "${playlistName}" (length: ${playlistName ? playlistName.length : 0})`);
  
  const csvContent = fs.readFileSync(filePath, 'utf-8');
  const lines = csvContent.split('\n').filter(line => line.trim());

  // Check if first line is header
  const firstLine = lines[0];
  const hasHeader = firstLine.includes('Track URI') || firstLine.includes('Track Name');
  
  // Skip header line if present
  const trackLines = hasHeader ? lines.slice(1) : lines;
  
  console.log(`   Header detected: ${hasHeader}`);
  console.log(`   Processing ${trackLines.length} track lines`);
  
  console.log(`   Header detected: ${hasHeader}`);
  console.log(`   Processing ${trackLines.length} track lines`);

  // Get current user
  const me = await spotifyApi.getMe();
  const userId = me.body.id;

  // Create new playlist
  console.log(`   Creating playlist: "${playlistName}"`);
  
  // Validate playlist name
  if (!playlistName || playlistName.trim().length === 0) {
    throw new Error('Playlist name cannot be empty');
  }
  
  const playlist = await spotifyApi.createPlaylist(playlistName.trim(), {
    description: `Imported from CSV on ${new Date().toLocaleDateString()}`,
    public: false
  });

  const playlistId = playlist.body.id;
  const playlistUrl = playlist.body.external_urls.spotify;
  console.log(`   ✅ Playlist created: ${playlistUrl}`);

  let added = 0;
  let failed = 0;
  let trackUris = [];

  // Process each track
  for (let i = 0; i < trackLines.length; i++) {
    const line = trackLines[i].trim();
    if (!line) continue;

    // Parse CSV line (handling commas in quoted fields)
    const parts = parseCSVLine(line);
    
    // Your CSV format: [Track URI, Track Name, Album Name, Artist Name(s), ...]
    // We need: Track URI (index 0), Track Name (index 1), Artist Name (index 3)
    
    if (parts.length < 4) {
      console.log(`   ⚠️  Skipping invalid line (not enough columns)`);
      failed++;
      continue;
    }

    const trackUri = parts[0]; // Spotify URI
    const trackName = parts[1]; // Track Name
    const artistName = parts[3]; // Artist Name(s)

    // If we have a valid Spotify URI, use it directly!
    if (trackUri && trackUri.startsWith('spotify:track:')) {
      try {
        trackUris.push(trackUri);
        added++;
        console.log(`   ✅ ${i + 1}/${trackLines.length}: Added "${trackName}" by ${artistName}`);

        // Add tracks in batches of 100 (Spotify API limit)
        if (trackUris.length === 100) {
          await spotifyApi.addTracksToPlaylist(playlistId, trackUris);
          trackUris = [];
        }
      } catch (err) {
        console.log(`   ❌ Error adding "${trackName}": ${err.message}`);
        failed++;
      }
    } else {
      console.log(`   ❌ ${i + 1}/${trackLines.length}: Invalid URI for "${trackName}"`);
      failed++;
    }

    // Rate limiting - wait a bit between requests
    await new Promise(resolve => setTimeout(resolve, 50));
  }

  // Add remaining tracks
  if (trackUris.length > 0) {
    await spotifyApi.addTracksToPlaylist(playlistId, trackUris);
  }

  console.log(`\n   📊 Results for "${playlistName}":`);
  console.log(`      ✅ Successfully added: ${added} tracks`);
  console.log(`      ❌ Failed to find: ${failed} tracks`);

  return {
    name: playlistName,
    added,
    failed,
    playlistUrl
  };
}

// Helper function to parse CSV line (handles quoted fields with commas)
function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  result.push(current.trim());
  return result.map(field => field.replace(/^"|"$/g, '')); // Remove surrounding quotes
}

app.listen(port, () => {
  console.log(`🎵 Spotify Playlist Importer`);
  console.log(`Open http://127.0.0.1:${port}/login to start\n`);
});