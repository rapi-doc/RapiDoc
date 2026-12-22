# Security Policy

This policy covers everything in this repository: RapiDoc, RapiDoc Mini, RapiFlow, RapiPdf, RapiMock, RapiDoc Portal, RapiDoc CLI, the integrations, and RapiDoc for Confluence.

## Report a vulnerability

[Send a private report on GitHub](https://github.com/rapi-doc/RapiDoc/security/advisories/new). Please don't open a public issue or pull request for it.

Include what you can of:

- the package or app, and its version
- what an attacker could do
- steps to reproduce it, or a small spec that shows it

Leave out real tokens, passwords and other people's data.

RapiDoc is maintained by volunteers. We aim to answer within 5 working days, and will tell you whether we could confirm the problem and what happens next. We credit you in the advisory unless you prefer otherwise. There is no paid bug bounty.

## Supported versions

Fixes go into the newest release of each package. Older major versions don't get security fixes, so please upgrade.

## When we fix it

The time runs from when we confirm the problem. Severity is the CVSS score.

| Severity | Score | Fixed within |
| :--- | :--- | :--- |
| Critical | 9.0 and up | 10 days |
| High | 7.0 to 8.9 | 4 weeks |
| Medium | 4.0 to 6.9 | 12 weeks |
| Low | below 4.0 | 25 weeks |

For RapiDoc for Confluence these are the limits [Atlassian sets for Marketplace apps](https://developer.atlassian.com/platform/marketplace/security-bugfix-policy/). For the other packages they are our goal.

## What we do in an incident

An incident is a vulnerability being used by an attacker, a release or account taken over, or data seen by someone who should not see it.

1. **Confirm**: find out what happened, since when, and which versions and people are affected. Keep a private record with times in a GitHub security advisory.
2. **Contain**: withdraw or deprecate the affected release, and revoke and replace any token or key that may be exposed.
3. **Notify Atlassian** if RapiDoc for Confluence is affected: [report it in their support portal](https://ecosystem.atlassian.net/servicedesk/customer/portal/34/group/109/create/4769) within 24 hours, even if some details are missing.
4. **Fix**: release a corrected version, with a test for the problem where possible.
5. **Tell users**: publish the advisory with the affected versions, the fix and any steps to take.
6. **Review**: write down the cause, and change what would have prevented it.
