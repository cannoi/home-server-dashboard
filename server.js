const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const http = require('http');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 8080;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// SQLite setup
const dbFile = path.join(__dirname, 'dashboard.db');
const db = new sqlite3.Database(dbFile, (err) => {
  if (err) {
    console.error('Error opening database', err.message);
  } else {
    console.log('Connected to SQLite database.');
    initDb();
  }
});

function initDb() {
  db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS apps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      status TEXT,
      port INTEGER,
      uptime TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, () => {
      db.get("SELECT count(*) as count FROM apps", (err, row) => {
        if (row && row.count === 0) {
          const stmt = db.prepare("INSERT INTO apps (name, status, port, uptime) VALUES (?, ?, ?, ?)");
          stmt.run("SoloHost Core", "running", 8080, "4 days");
          stmt.run("Media Vault", "running", 8096, "12 hours");
          stmt.run("Home Assistant", "running", 8123, "2 days");
          stmt.run("File Browser", "stopped", 8081, "0 mins");
          stmt.finalize();
        }
      });
    });

    db.run(`CREATE TABLE IF NOT EXISTS alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      message TEXT,
      severity TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, () => {
      db.get("SELECT count(*) as count FROM alerts", (err, row) => {
        if (row && row.count === 0) {
          const stmt = db.prepare("INSERT INTO alerts (message, severity) VALUES (?, ?)");
          stmt.run("CPU temperature nominal at 42°C", "info");
          stmt.run("Storage partition /data is at 78% capacity", "warning");
          stmt.finalize();
        }
      });
    });
  });
}

// Health endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API endpoints
app.get('/api/metrics', (req, res) => {
  res.json({
    cpu: Math.floor(Math.random() * 30) + 12,
    memory: Math.floor(Math.random() * 20) + 45,
    disk: 78,
    uptime: '5 days, 4 hours'
  });
});

app.get('/api/apps', (req, res) => {
  db.all("SELECT * FROM apps", [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.post('/api/apps/:id/action', (req, res) => {
  const appId = req.params.id;
  const { action } = req.body;
  
  let newStatus = action === 'restart' ? 'running' : (action === 'start' ? 'running' : 'stopped');
  
  db.run("UPDATE apps SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [newStatus, appId], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    db.get("SELECT * FROM apps WHERE id = ?", [appId], (err, row) => {
      res.json({ success: true, app: row });
    });
  });
});

app.get('/api/alerts', (req, res) => {
  db.all("SELECT * FROM alerts ORDER BY created_at DESC LIMIT 5", [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Home Server Dashboard running on port ${PORT}`);
});

module.exports = server;
