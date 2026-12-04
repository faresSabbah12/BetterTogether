# Production deployment

The `CI` workflow deploys a successful push to the `development` branch after
both build jobs pass. It builds the React application into the ASP.NET Core
application's `wwwroot`, uploads the published application to `/root/better`,
restarts `bettertogether.service`, and checks `/api/health` on port 5000.

## GitHub production environment

In the repository, open **Settings → Environments**, create an environment named
`production`, and add these environment variables:

| Variable                     | Value                                         |
| ---------------------------- | --------------------------------------------- |
| `DEPLOY_HOST`                | The server's DNS name or IP address           |
| `DEPLOY_PORT`                | SSH port; optional, defaults to `22`          |
| `DEPLOY_USER`                | SSH user; optional, defaults to `root`        |
| `VITE_CLERK_PUBLISHABLE_KEY` | The Clerk publishable key used by the browser |

Add these environment secrets:

| Secret               | Value                                                  |
| -------------------- | ------------------------------------------------------ |
| `DEPLOY_SSH_KEY`     | The private Ed25519 key authorized for the deploy user |
| `DEPLOY_KNOWN_HOSTS` | The trusted server host-key line, including hostname   |

Generate a dedicated deployment key on an administrator's trusted computer and
add its public key to the server deploy user's `authorized_keys`. Obtain the
known-hosts value from that same trusted network and verify its fingerprint
against the server before saving it in GitHub. Do not commit either value.

## Service requirements

`bettertogether.service` must run the published DLL from `/root/better` and bind
only to the local port Nginx proxies to. Its production environment needs at
least these values (an `EnvironmentFile` readable only by root is recommended):

```ini
ASPNETCORE_URLS=http://127.0.0.1:5000
ASPNETCORE_ENVIRONMENT=Production
Clerk__Issuer=https://YOUR-CLERK-INSTANCE.clerk.accounts.dev
Clerk__SecretKey=YOUR-CLERK-SECRET
Cors__Origins__0=https://better-together.win
Cors__Origins__1=https://www.better-together.win
# Required: the key ring that encrypts saved Noor chats. The API refuses to start
# without it. Keep it outside the deploy output, readable only by root.
DataProtection__KeysPath=/root/better-keys
# Optional: enables Noor's model-generated responses. Without it she uses the
# site's local content search.
OPENROUTER_API_KEY=YOUR-OPENROUTER-KEY
# Optional: gives Noor one fixed voice on every device (Google Cloud Text-to-Speech).
# Without it the browser reads her answers with the device's own voice.
GoogleTts__ApiKey=YOUR-GOOGLE-TTS-KEY
```

The SQLite database is stored at `/root/better/bettertogether.db`. Deployment
overwrites published application files but does not delete that database or
other files already in the directory.

Saved Noor chats in that database are encrypted with the keys in
`DataProtection__KeysPath`. Create the folder once (`mkdir -m 700 /root/better-keys`)
and back it up **separately** from the database. A database backup without
its keys cannot be read, and if the keys are lost, saved chats are lost too.
Chats expire after 30 days anyway, so at most a month of history is affected.

## TLS check

The Nginx `server_name` and certificate must both cover `better-together.win`
and `www.better-together.win`. Confirm the names with `certbot certificates`
before deployment. The workflow verifies the public HTTPS health endpoint after
every release.
