# bf2-asp-service

A modernized Next.js web service for Battlefield 2 ASP (After Action / Statistics Provider) database integration and stats handling, optimized for mobile and desktop viewports.

> **Project Background:** This service is a modern Next.js rewrite of the legacy PHP ASP backend from [startersclan/bf2stats (v2.9.4)](https://github.com/startersclan/bf2stats). Unlike the original PHP ASP panel, this Next.js implementation removes the web login system and administrative UI—all database and service settings are managed directly via environment variables (`.env.example`) and `config/whitelist.json`
>
> Its best to setup the original php ASP in a secure location as it runs the SQL install.

## Prerequisites

- [Node.js](https://nodejs.org) (v20.9 or later recommended for Next.js 16)
- [MySQL](https://mysql.com) or MariaDB database (compatible with `bf2stats` 2.9.4 schema)
- [PM2](https://keymetrics.io) (Recommended for production process management)

---

## Getting Started

### 1. Clone the Repository
```bash
git clone https://github.com/TresIqus94/bf2-asp-service.git
cd bf2-asp-service
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Because this service has no web login or admin dashboard, all database and ASP configuration variables are controlled through your environment file. Copy `.env.example` to `.env.local` (or `.env`) and update your values:
```bash
cp .env.example .env.local
```

### 4. Whitelist Game Servers
For Battlefield 2 game servers to submit stats to this ASP service, their IP addresses must be whitelisted in `config/whitelist.json` (`bf2-asp-service/config/whitelist.json`).

Open or create `config/whitelist.json` and add the authorized server IP addresses:
```json
[
  "127.0.0.1",
  "YOUR_GAME_SERVER_IP"
]
```
*(Note: If you add or remove server IPs later, restart or reload the service so the updated whitelist takes effect.)*

### 5. Build the Application
Build the Next.js production bundle before starting the service:
```bash
npm run build
```

---

## Running the Service

### Option A: Standard Node.js Start (Port 3000)
By default, running Next.js directly uses **port 3000**:
```bash
npm start
```
*(For local development with hot-reloading, run `npm run dev` instead.)*

To run directly on a different port without PM2:
```bash
npm start -- -p 3001
```

### Option B: Production with PM2 (`ecosystem.config.js`)
This repository includes a pre-configured `ecosystem.config.js` set to run on **port 3001** (useful when running alongside `bf2-leaderboard` on port 3000).

**Start with PM2:**
```bash
pm2 start ecosystem.config.js
```

**Changing the PM2 Port:**
If you want `bf2-asp-service` to run on **port 3000** (or any custom port), open `ecosystem.config.js` and update both `args` and `PORT`:
```javascript
module.exports = {
  apps: [
    {
      name: 'bf2-asp',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3000', // Change port here
      cwd: __dirname,
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: 3000, // Match port here
      },
    },
  ],
};
```
After editing `ecosystem.config.js`, reload the process:
```bash
pm2 reload ecosystem.config.js --update-env
```

---

## Reverse Proxy Configuration

To route traffic from a domain or standard HTTP/HTTPS ports (`80`/`443`) to `bf2-asp-service`, use one of the configurations below. 

> **Note:** The examples below point to **port 3001** (matching the default `ecosystem.config.js`). If you configured the app to run on **port 3000** or another port, update the port number accordingly.

### Caddy (Automatic HTTPS)
Add the following block to your `Caddyfile`:

```caddyfile
yourdomain.com {
    reverse_proxy localhost:3001
}
```
Reload Caddy to apply the changes:
```bash
sudo systemctl reload caddy
```

### Nginx
Create a site configuration file at `/etc/nginx/sites-available/bf2-asp`:

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
```
Enable the configuration and restart Nginx:
```bash
sudo ln -s /etc/nginx/sites-available/bf2-asp /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### Apache
Enable the required proxy modules:
```bash
sudo a2enmod proxy proxy_http proxy_wstunnel rewrite
```

Create a VirtualHost file at `/etc/apache2/sites-available/bf2-asp.conf`:

```apache
<VirtualHost *:80>
    ServerName yourdomain.com

    ProxyPreserveHost On
    ProxyRequests Off

    RewriteEngine On
    RewriteCond %{HTTP:Upgrade} =websocket [NC]
    RewriteRule /(.*)           ws://localhost:3001/\$1 [P,L]

    ProxyPass / http://localhost:3001/
    ProxyPassReverse / http://localhost:3001/
</VirtualHost>
```
Enable the site and restart Apache:
```bash
sudo a2ensite bf2-asp.conf
sudo systemctl restart apache2
```
