# Black Vault · v0.1 beta

**Read-only. Never touches your coins.**
Black Vault cannot send, receive or move funds. There is no code for it. No keys, no seeds, no wallet.

A private, local-first wealth tracker: crypto, cash, gold and silver, stocks, bonds, watches, property and vehicles in one number, and the Freedom clock, which shows how long you could live on what you own.

**No account. No KYC. No servers.** Everything you enter stays on your device, encrypted with a passphrase only you know.

## How it was built

Built and maintained by **CryptoPASOK**. AI-assisted, built in the open. An independent human code review is in progress before the public launch, and everyone is welcome to review it. If you find a problem, please open an issue.

## Run it locally

1. Download this repository (Code → Download ZIP) and unzip it.
2. Double-click `index.html`. It opens in your browser and works right away.

Optional, for the offline and install features, serve the folder instead:

    python3 -m http.server 8080

then open `http://localhost:8080`.

## Files

- `index.html` – the page
- `core.js` – all calculations as pure functions (values, Freedom clock, scenarios, history checks, passphrase strength)
- `app.js` – the app logic and screens
- `i18n.js` – English translations
- `styles.css` – the look
- `vendor/qrcode.js` – QR code generator (MIT, Kazuhiko Arase)
- `manifest.webmanifest`, `icon-*.png` – so it installs like an app
- `sw.js` – keeps the app working offline (caches only the app's own files)
- `tests/` – unit tests for `core.js`

No build step, no dependencies, no CDNs. Scripts load only from the app's own files (CSP `script-src 'self'`).

## Tests

With Node 18 or newer, from this folder:

    node --test

The tests check every calculation in `core.js`. They need nothing installed.

## Install on iPhone

1. Open the app's address in **Safari**.
2. Share button → **Add to Home Screen** → Add.

## What leaves your device

Only requests for public prices (CoinGecko): crypto, and gold/silver through tokenized PAXG/KAG. CoinGecko sees your IP and which prices are asked for, never your amounts or holdings. Use Tor or a VPN to hide even that. To route prices through your own proxy, add its address to the `connect-src` of the Content-Security-Policy in `index.html`, then run once in the browser console:

    localStorage.setItem('vault.api', 'https://your-proxy.example/api/v3')

## Your data

Your vault lives only on the device. Use the app's encrypted backup regularly: if the device is lost or the browser data is cleared, the backup is the only copy. Nobody can recover it, not even us.

## License

GNU AGPL-3.0
