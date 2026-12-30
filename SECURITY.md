# Security Policy

## Architecture & Privacy

- **Web App:** Runs 100% client-side in your browser with **zero network requests**. Pasted stack traces never leave your machine.
- **CLI & Core Engine:** Zero runtime dependencies. No telemetry or external API calls.

## Supported Versions

| Version | Supported |
| --- | --- |
| `0.1.x` | Yes |

## Reporting a Vulnerability

If you discover a security vulnerability (for example, an XSS vector in the web UI, a ReDoS issue in parser/secret regexes, or a missed credential redaction case):

1. Please **do not** open a public issue with exploit details.
2. Report it privately using GitHub Security Advisories:
   **https://github.com/Denowen/strim/security/advisories/new**
3. Include a minimal sanitized reproduction (never include real secrets or production customer data).

We will acknowledge reports promptly and work on a fix as quickly as possible.
