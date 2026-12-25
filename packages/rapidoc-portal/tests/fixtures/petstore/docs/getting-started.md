# Welcome to the Petstore Developer Portal

Petstore sells pets and looks after them. Its APIs let you order a pet, book its check-ups and read its health records.

---

## Environments

| Environment | Base URL | Use it for |
| :--- | :--- | :--- |
| **Test** | `https://api.test.petstore.example` | Building your integration |
| **Live** | `https://api.petstore.example` | Real pets |

---

## The APIs

1. **Petstore API**: pets, orders and users.
2. **Appointments API**: vets, free slots and bookings, in two versions.
3. **Clinic API**: patients, visits and vaccinations.
4. **Shelters API**: pets for adoption from partner shelters.
5. **Billing API**: invoices and payments.

The [API Catalog](/catalog) lists all of them.

---

## Rate limits

- **Test**: 100 requests a minute.
- **Live**: 1,000 requests a minute.

Above that you get `429 Too Many Requests`, with the seconds to wait in the `Retry-After` header.

---

## Your first call

Ask for the pets you can order today. It needs no token:

```sh
curl 'https://petstore3.swagger.io/api/v3/pet/findByStatus?status=available'
```

You get a list. Each pet has an `id`, which is what an order needs:

```json
[
  {
    "id": 10,
    "name": "Biscuit",
    "category": { "id": 1, "name": "Dogs" },
    "photoUrls": ["https://example.com/biscuit.jpg"],
    "status": "available"
  }
]
```

---

## What to read next

- [Order a Pet](/docs/guides/order-a-pet) places an order for it.
- [Authentication](/docs/authentication) explains tokens and keys.
- [Book a Check-up](/docs/guides/book-a-checkup) takes the new pet to the clinic.
- [Errors](/docs/errors) lists what can go wrong, and what to do about it.
