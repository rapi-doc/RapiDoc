---
"rapidoc": minor
"@rapidoc/cli": minor
"@rapidoc/mcp": minor
---

RapiFlow runs `regex` and `jsonpath` success criteria (RFC 9535 queries), steps that call another workflow of the same document (`$outputs`, `$workflows.<id>.outputs`), and an `authenticate` hook that supplies a security scheme's credentials, asked once per run and again after a 401; `<rapi-flow>`'s `hooks` property takes it too. `rapidoc flow run` checks each response against the step's OpenAPI operation (status code, content type, required headers, schema), with `--severity` and `--allow-additional-properties`; adds `--fill-requests`, `--coverage`, mTLS with `--client-cert`, `--client-key` and `--ca-cert`, and Redocly Respect's `--max-fetch-timeout` and `--execution-timeout` as other names for the timeouts.
