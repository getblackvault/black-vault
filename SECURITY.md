# Black Vault · security model and review checklist

Black Vault is a read-only wealth tracker. It has no wallet code: it cannot create transactions, hold keys or move funds. It has no backend: all data lives in the user's browser.

This file is for anyone reviewing the code. A focused review takes about 2–4 hours.

## What the app stores, and where

| Data | Where | Protection |
|---|---|---|
| Portfolios, assets, income, expenses | `localStorage` (`vault.v1`) | Plain JSON only if the user skips the passphrase at first open (or removes it later) |
| Encrypted vault (after a passphrase is set) | `localStorage` (`vault.enc.v1`) | AES-256-GCM, key from PBKDF2-SHA256, 600,000 iterations (older 310,000 vaults open and are re-encrypted at 600,000 on unlock), random 16-byte salt, random 12-byte IV per save. The iteration count is stored in the blob (`it`) |
| Price cache | `localStorage` (`vault.prices.v1`) | Public data only, not written while encrypted |
| UI state (view, nudges, last backup time) | `sessionStorage` / `localStorage` | No financial data |

## Network

- The only outbound requests go to `https://api.coingecko.com/api/v3` for public prices (`/coins/markets`, `/search`, `/coins/{id}/market_chart`), with `credentials: 'omit'` and `referrerPolicy: 'no-referrer'`.
- Requests contain coin ids (and, for `/search`, the text the user types to find a coin), never amounts. `/coins/markets` always asks for a fixed list of 100 popular coins (`COVER`) plus the user's coins, sorted, in one request.
- **Live prices: Off** (Settings) stops every request: no price refresh, no search, no history. Prices are entered by hand.
- The Content-Security-Policy allows `connect-src` to CoinGecko only, and `script-src 'self'`: scripts run only from the app's own files (no inline scripts, no `eval`). Inline styles are still allowed.
- No analytics, no fonts or scripts from CDNs, no cookies.

## Please check

0. **Calculations** live in `core.js` as pure functions, with unit tests in `core.test.js` (`node --test`).

1. **Crypto**: `derive()`, `encO()`, `decO()`. Is the IV unique per encryption? Is the key non-extractable? Is the iteration count reasonable?
2. **Lock and unlock**: `lock()`, `unlock()`. After locking, is anything readable in memory or storage without the passphrase?
3. **Backups**: the `exp` and `imp` actions. Encrypted backups use their own salt. Can a crafted backup file cause script execution? (All user strings are rendered through `esc()`. Unknown asset kinds are coerced to `other`.)
4. **Rendering**: every `innerHTML` template. Any user-controlled field not passed through `esc()`?
5. **Network**: confirm there are no requests other than CoinGecko, and that none include user amounts.
6. **No fund movement**: confirm there is no code that signs, sends or receives transactions, and no code that handles seeds or private keys.
7. **Service worker** (`sw.js`): caches only same-origin app files, and passes cross-origin requests straight to the network.

## Known limits

- If the user skips the passphrase, data is readable by anyone with access to the browser profile. The app says so when skipping, and nudges later.
- With live prices on, the price provider sees the user's IP address, and any held coin that is not in the cover list. Users can use Tor or a VPN, or turn live prices off.
- Values for property, vehicles, watches and stocks are estimates from rates the user enters.

## Reporting

Please report security issues privately first: open an issue at https://github.com/getblackvault/black-vault/issues that says only "security report", and we will reply with a private channel. For ordinary bugs, open an issue with the details.
