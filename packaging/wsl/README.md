# dweb WSL Distro

**dweb** packaged as an Alpine Linux-based WSL (Windows Subsystem for Linux) distribution. Includes dweb-server with P2P networking, AI agent, and web IDE — all pre-configured and ready to use.

## Requirements

- Windows 11, or Windows 10 22H2+
- **WSL 2.4.4+** (`wsl --update`) for the `.wsl` install path
- 1 GB+ free disk space, 2 GB+ RAM recommended
- Internet connection for first-time setup

## Install (recommended — `.wsl`)

Download `dweb.wsl` from the [latest GitHub Release](https://github.com/Awaiswilll/dweb/releases/latest), then in PowerShell:

```powershell
wsl --update
wsl --install --from-file .\dweb.wsl
wsl -d dweb
```

Open **http://localhost:49737** in your Windows browser.

You can also double-click `dweb.wsl` in File Explorer. The distro is registered as `dweb` with a Windows Terminal profile and Start-menu shortcut automatically.

### Useful commands

```powershell
wsl -d dweb                       # shell
wsl -d dweb -e dweb-start         # start dweb server
wsl -d dweb -e dweb-status        # health check
wsl --unregister dweb             # remove the distro
```

## Install (legacy — rootfs tarball)

For older WSL versions that do not support `--from-file`:

```powershell
curl -LO https://github.com/Awaiswilll/dweb/releases/latest/download/dweb-wsl-rootfs.tar.gz
wsl --import dweb ./dweb-wsl/ ./dweb-wsl-rootfs.tar.gz --version 2
wsl -d dweb
```

## What's Included

| Component | Description |
|-----------|-------------|
| **dweb-server** | P2P Dev + Hosting Platform — serves the React frontend on port 49737 |
| **AI Agent** | 100+ free AI models across 15+ providers (OpenAI, Anthropic, Google, Groq, more) |
| **P2P Networking** | Peer-to-peer relay, domain resolution, cross-instance communication |
| **pm2** | Production process manager (pre-installed) |
| **Alpine Linux** | Lightweight, secure base operating system (~38MB rootfs) |

## Usage

### Starting/Stopping dweb

```bash
# Inside WSL:
dweb-start          # Start dweb-server
dweb-stop           # Stop dweb-server
dweb-restart        # Restart dweb-server
dweb-status         # Check if running
dweb-logs           # View server logs
```

Or using service commands directly:

```bash
sudo rc-service dweb start
sudo rc-service dweb stop
```

### Ollama (Local AI — Optional)

Ollama is not pre-installed to keep the distro size minimal. Install it on first use:

```bash
curl -fsSL https://ollama.com/install.sh | sh
```

Then pull your first model:

```bash
ollama pull llama3.2
```

### File System

| Path | Purpose |
|------|---------|
| `/opt/dweb/` | dweb code (server + frontend) |
| `/var/log/dweb.log` | Server logs |
| `/etc/init.d/dweb` | OpenRC service script |
| `/etc/wsl-distribution.conf` | WSL install/OOBE configuration |
| `/home/dweb/` | Default user home |

## Build from source

```bash
git clone https://github.com/Awaiswilll/dweb.git
cd dweb
npm install
npm run build
bash packaging/wsl/build-wsl-distro.sh
```

This produces:

| File | Use |
|------|-----|
| `packaging/wsl/dweb.wsl` | `wsl --install --from-file` (WSL 2.4.4+) |
| `packaging/wsl/dweb-wsl-rootfs.tar.gz` | `wsl --import` (legacy) |

To convert an existing tarball without rebuilding:

```bash
bash packaging/wsl/make-wsl-file.sh \
  packaging/wsl/dweb-wsl-rootfs.tar.gz dweb.wsl
```

The converter adds `/etc/wsl-distribution.conf`, `/etc/oobe.sh`, an icon, a Windows Terminal profile, and applies WSL hygiene (removes `/etc/resolv.conf`, clears password hashes, root-owned configs, no kernel/initramfs).

### Docker-only build

```bash
docker build -t dweb-wsl -f packaging/wsl/Dockerfile .
docker run --name dweb-wsl-temp dweb-wsl /bin/true
docker export dweb-wsl-temp -o packaging/wsl/dweb-wsl-rootfs.tar.gz
docker rm dweb-wsl-temp
bash packaging/wsl/make-wsl-file.sh packaging/wsl/dweb-wsl-rootfs.tar.gz dweb.wsl
```

The same rootfs is published as a Docker image on every push to `main`:

```powershell
docker pull awaiswill/dweb:latest
```

Tagged builds (`v*`) publish `dweb.wsl`, the rootfs tarball and a `SHA256SUMS` file as GitHub Release assets.

### Inline install (existing WSL)

```bash
# Inside an Alpine WSL instance:
bash packaging/wsl/install.sh
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `49737` | dweb-server HTTP port |
| `RELAY_PORT` | `49736` | P2P relay port |
| `NODE_ENV` | `production` | Node.js environment |
| `DISPLAY` | `:0` | X display (for WSL) |
| `BROWSER` | `none` | Browser launcher (none = headless) |

## Troubleshooting

### Port 49737 already in use

```bash
sudo netstat -tlnp | grep 49737
PORT=49738 node /opt/dweb/dweb.cjs
```

### dweb won't start

```bash
dweb-logs
node --version
dweb-restart
```

### WSL import fails

```powershell
wsl --set-default-version 2
wsl --status
wsl --update
```

### Ollama not responding

```bash
ollama serve
ollama ps
ollama pull llama3.2
```

### Network issues

```powershell
curl http://localhost:49737/ping
# From an elevated PowerShell:
net stop wslservice
wsl --shutdown
wsl -d dweb
```

## Updating

```bash
# Inside WSL:
cd /opt/dweb
git pull
npm install
npm run build
dweb-restart
```

## Uninstall

```powershell
wsl --unregister dweb
Remove-Item -Recurse -Force ./dweb-wsl
```

## License

MIT — see [LICENSE](../../LICENSE) for details.
