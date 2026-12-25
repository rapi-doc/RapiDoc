# Authentication

Browsing pets needs no sign-in. Everything else takes a token or a key.

---

## Access token

Sign in with OAuth 2.0 and send the token:

```http
GET /clinic/patients HTTP/1.1
Host: api.petstore.example
Authorization: Bearer eyJhbGciOiJSUzI1NiJ9...
```

---

## API key

Servers of partner shelters send their key:

```http
POST /shelters/listings HTTP/1.1
Host: api.petstore.example
X-Partner-Key: YOUR_KEY
```

---

## Keep keys safe

:::lock{title="Keep live keys secret"}

Never put a live key in a web page or a repository. Read it from an environment variable, such as `PETSTORE_API_KEY`.

:::
