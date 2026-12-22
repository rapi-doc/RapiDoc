---
title: Use RapiDoc for Your FastAPI Docs
description: Add RapiDoc to a FastAPI app with one line, next to Swagger UI or in its place, and when the built-in docs are all you need.
date: 2026-12-22
author: Mrinmoy Majumdar
authorBio: Creator and maintainer of RapiDoc
authorUrl: https://github.com/mrin9
---

FastAPI gives you API docs for free: Swagger UI at `/docs` and ReDoc at `/redoc`, both drawn from the OpenAPI document it generates from your code. For many projects that is enough.

Because the docs come from a standard OpenAPI document, you can also swap the page that draws it. This post shows how to do that with [RapiDoc](/rapidoc/), an open-source API reference. I maintain RapiDoc, so read this as a how-to from its author, not a neutral review.

## Add it next to Swagger UI

You don't have to replace anything to try it. Install the package:

```bash
pip install rapidoc "fastapi[standard]"
```

Save this as `main.py`:

```python title="main.py"
from fastapi import FastAPI
from pydantic import BaseModel, Field
from rapidoc.fastapi import setup_rapidoc

app = FastAPI(title="Bookstore API")


class Book(BaseModel):
    title: str = Field(min_length=1, max_length=200, examples=["The Dispossessed"])
    isbn: str = Field(
        pattern=r"^\d{13}$",
        description="ISBN-13, digits only",
        examples=["9780061054884"],
    )
    price: float = Field(gt=0, description="Price in USD", examples=[15.99])


@app.post("/books", tags=["Books"], summary="Add a book", status_code=201)
def add_book(book: Book) -> Book:
    return book


setup_rapidoc(
    app,
    ui_path="/reference",
    options={"render_style": "view", "color_scheme": "light"},
)
```

Run it:

```bash
fastapi dev main.py
```

Swagger UI is still at `http://127.0.0.1:8000/docs`, and RapiDoc is at `http://127.0.0.1:8000/reference`. Both read the same `/openapi.json`, so your routes and models stay as they are.

## A layout you already know

The two options above, `view` and `light`, give the layout closest to Swagger UI: operations listed under their tags, opening in place when you click them. Here are both on a slightly larger bookstore API:

[![The same FastAPI app in Swagger UI and in RapiDoc, both light: operations listed under the tags Books, Orders and Authors](/assets/images/blog/fastapi-list.webp#fade-light)](/assets/images/blog/fastapi-list.webp)

If your team knows Swagger UI, there is little to relearn. The differences show when you open an operation.

### The whole schema, with fewer clicks

This is `POST /orders` in both, after opening it and choosing the schema:

[![POST /orders with its schema open. Swagger UI shows three top-level fields, with the nested ones collapsed. RapiDoc shows every nested field, with the response next to the request](/assets/images/blog/fastapi-schema.webp#fade-light)](/assets/images/blog/fastapi-schema.webp)

Swagger UI starts with the nested objects collapsed, so you expand `lines` and `ship_to` to see what goes in them. RapiDoc shows the full tree at once, laid out like the JSON you will send, with types, required fields and the descriptions from your Pydantic models.

It also uses the width of the page: the request is on the left and the response on the right, so you can see both without scrolling between them.

### Try a request where you read about it

In RapiDoc the request is ready to edit as soon as you open the operation, filled in from your Pydantic `examples`. Press **TRY** and the response appears right below:

[![RapiDoc after pressing TRY on POST /orders: the editable request body, and the 201 response below it](/assets/images/blog/fastapi-try.webp#fade-light)](/assets/images/blog/fastapi-try.webp)

That is two clicks from the list: open, then TRY. Swagger UI takes three: open, **Try it out**, then **Execute**. You can save one there with `FastAPI(swagger_ui_parameters={"tryItOutEnabled": True})`. It is a small difference, but you make those clicks every time you check an endpoint.

## Replace Swagger UI

If you prefer it, drop `ui_path`:

```python
setup_rapidoc(app, options={"render_style": "view", "color_scheme": "light"})
```

RapiDoc now takes over `/docs`. ReDoc stays at `/redoc`; to remove that too, create the app with `FastAPI(redoc_url=None)`.

## Then make it yours

Once the familiar layout is in place, you can change it one option at a time.

**Dark mode.** Set `"color_scheme": "dark"`, or `"auto"` to follow the reader's system. FastAPI's Swagger UI page is always light: Swagger UI has a dark mode, but its switch is in a top bar that FastAPI's page leaves out.

**A sidebar, for bigger APIs.** `"render_style": "focused"` lists the operations in a sidebar and shows one at a time. Here it is in dark:

[![RapiDoc in its focused layout and dark colors: operations in a sidebar, and one operation with its full schema](/assets/images/blog/fastapi-focused-dark.webp#fade-dark)](/assets/images/blog/fastapi-focused-dark.webp)

**One long page.** `"render_style": "read"`, the default, shows everything on one page with a sidebar, for readers who go from top to bottom.

**A request window.** `"try_style": "dialog"` opens a larger window from the TRY button, with the request on the left and the response on the right:

[![RapiDoc's request dialog after sending POST /orders, with the request body on the left and the 201 response on the right](/assets/images/blog/rapidoc-try-dialog.webp)](/assets/images/blog/rapidoc-try-dialog.webp)

They combine, for example:

```python
setup_rapidoc(
    app,
    options={
        "render_style": "focused",
        "color_scheme": "auto",
        "try_style": "dialog",
    },
)
```

**Your logo.** RapiDoc's page has a logo at the top left, and you can put your own there. There is no `logo` option for it yet; `head` adds markup to the page, and a short script there puts the image in RapiDoc's `logo` slot:

```python
LOGO = """<script>
  addEventListener("DOMContentLoaded", () => {
    const logo = Object.assign(new Image(), { src: "/static/logo.svg", alt: "Bookstore", height: 36 });
    logo.slot = "logo";
    document.querySelector("rapi-doc").append(logo);
  });
</script>"""

setup_rapidoc(app, head=LOGO)
```

Point `src` at an image your app serves. FastAPI's Swagger UI page has no logo to replace.

Every other setting, including themes and your own colors, is in the [attribute reference](/docs/rapidoc/reference/).

## Offline and internal networks

By default, FastAPI's docs pages load Swagger UI and ReDoc from a CDN, so they stay blank on a network without internet access. FastAPI [documents how to host those files yourself](https://fastapi.tiangolo.com/how-to/custom-docs-ui-assets/).

The `rapidoc` package includes its JavaScript file, and your app serves it. There is nothing to set up. If you would rather use a CDN, pass `assets="cdn"`.

## When the built-in docs are enough

Stay with Swagger UI if:

- your API is small, with few nested models to look through
- your team already knows it, and nobody is asking for anything else
- you rely on a Swagger UI plugin or on custom code written for it

There is also a dependency to weigh: FastAPI's docs need no extra package, and this one does.

If you are unsure, run both for a week with `ui_path="/reference"` and ask the people who use your API which one they open.

## Next steps

- [FastAPI, Starlette and Django setup](/docs/integrations/python/)
- [Try RapiDoc on your own spec](/sandbox/), with nothing to install
- [Report a problem or ask a question](https://github.com/rapi-doc/RapiDoc/issues)
