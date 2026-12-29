---
title: "Rendering an OpenAPI Spec: RapiDoc's Take"
description: From Swagger UI's accordion and Redoc's three panels to RapiDoc's four render styles, and why RapiDoc kept a sidebar and one main column.
date: 2026-12-29
author: Mrinmoy Majumdar
authorBio: Creator and maintainer of RapiDoc
authorUrl: https://github.com/mrin9
---

An OpenAPI document describes an API. It says nothing about how the page that shows it should look, so every tool that draws one has to decide. This post is about the decisions [RapiDoc](/rapidoc/) made, and the two tools it was answering when it started. I maintain RapiDoc, so read it as the author's account, not a neutral review.

## Two answers, each with a gap

**Swagger UI** came first: every operation is a row, grouped under its tag, and a row opens in place like an accordion. It is a tool for the developers of the API. You open a row, press a button and call the endpoint. As a tool it works well. As documentation it is harder to like: it looks like a utility, and it is not careful with space. An open operation is one tall column, so the request and its response are rarely on screen together, and nested schemas start out collapsed.

**Redoc** answered the looks. It gave API docs three panels: a menu, the description in the middle, and code samples on a dark panel at the right. It reads like documentation, which made it a common choice for public docs. What it left out was the thing developers liked most in Swagger UI: its open-source edition has no way to send a request from the page.

Here is the same operation of the Petstore API in both:

[![POST /pet in Swagger UI, as an open row in a list of operations, and in Redoc 2, with a menu, the description and a dark panel of samples](/assets/images/blog/render-styles-swagger-redoc.webp#fade-light)](/assets/images/blog/render-styles-swagger-redoc.webp)

So a team had to choose: a console that doesn't read like docs, or docs with no console. RapiDoc started in 2019 to give both in one page.

## Two styles to start with

The first versions had two render styles, and both are still there.

`render-style="view"` is the one Swagger UI users know: a list of operations that open in place.

[![RapiDoc's view style: the list of operations, with POST /pet open and its request schema drawn as a tree](/assets/images/blog/render-styles-view.webp#fade-light)](/assets/images/blog/render-styles-view.webp)

`render-style="read"` is the long form: a sidebar, and the whole API as one continuous page to read from top to bottom.

[![RapiDoc's read style: a sidebar of operations, and the request and response of POST /pet in the main column](/assets/images/blog/render-styles-read.webp#fade-light)](/assets/images/blog/render-styles-read.webp)

Both have a working TRY button, so the choice between a console and docs went away.

The other half of the work was space, above all for big schemas. RapiDoc draws a schema as a tree shaped like the JSON you will send, with the type, the constraints and the description on each field's own line. Nested objects are open, so you see the whole shape without a click for each level. And where the page is wide enough, the `view` style puts the request and the response side by side.

## Then everything became three columns

The layout that won the market was neither of these. It was the three-column page that Stripe's API reference made famous: navigation on the left, prose in the middle, code on the right. It is a good layout, clean and modern, and one documentation tool after another adopted it.

That is also its problem today. Nearly every tool draws the same three columns, and you often can't tell which one made the page you are reading.

RapiDoc stayed with a sidebar and one main column. Three reasons have held up:

- **It looks like your product.** The page is a plain content page with no dark code column that carries a tool's signature, so it takes a brand's colors and fonts and sits inside an existing site without looking borrowed.
- **The content gets the width.** A wide schema, a long example or a table of parameters has the whole column, where a three-column page gives it a third.
- **It suits the people who use it.** RapiDoc's users are mostly teams who embed the reference in their own product or portal. That is a smaller group than "everyone", and this layout fits them.

## Two ways to try a request

In the main column, the Try console is part of the operation. You fill in the parameters where they are described, press TRY, and the response appears below, with the description still on screen:

[![RapiDoc after TRY on GET /pet/findByStatus: the parameter, the TRY button and the response in the operation itself](/assets/images/blog/render-styles-try-inline.webp#fade-light)](/assets/images/blog/render-styles-try-inline.webp)

That is the quickest way to check an endpoint: you never leave the place you were reading.

Some requests need more room: many headers, a large body, a response you want to compare with what you sent. For those, `try-style="dialog"` opens a request window from the TRY button, with the request on the left and the response on the right:

[![RapiDoc's request dialog after sending POST /pet: auth, query, headers and body on the left, the 200 response on the right](/assets/images/blog/render-styles-try-dialog.webp)](/assets/images/blog/render-styles-try-dialog.webp)

You pick one of the two for the whole page.

## Large specs: show less at a time

One long page works until the spec has hundreds of operations. Then the browser has a very large page to build, and the reader has a very long one to scroll. Two more styles cut the spec into smaller parts.

`render-style="focused"` shows one operation at a time. The sidebar lists everything; the main column holds only what you picked. Here it is in dark:

[![RapiDoc's focused style in dark colors: the sidebar, and only POST /store/order in the main column](/assets/images/blog/render-styles-focused.webp#fade-dark)](/assets/images/blog/render-styles-focused.webp)

`render-style="tag"` shows one tag at a time: its description, then all its operations as one page, with links to the previous and next tag. It stays as light as `focused` on a large spec and still reads like `read`, because operations that belong together stay together.

[![RapiDoc's tag style: the store tag with a list of its four operations, then the first of them](/assets/images/blog/render-styles-tag.webp#fade-light)](/assets/images/blog/render-styles-tag.webp)

## Which one to pick

| Style | What it shows | Use it for |
| :--- | :--- | :--- |
| `view` | A list of operations that open in place | Internal tools, teams used to Swagger UI |
| `read` | The whole API as one page, with a sidebar | Small and medium APIs that people read through |
| `focused` | One operation at a time | Large specs, and readers who look up one endpoint |
| `tag` | One tag at a time | Large specs that should still read like a document |

It is one attribute, and the spec stays as it is:

```html
<rapi-doc spec-url="openapi.yaml" render-style="tag" try-style="dialog"></rapi-doc>
<script type="module" src="https://unpkg.com/rapidoc/dist/rapidoc-min.js"></script>
```

## Next steps

- See each style on a live page: [view](/examples/render-view/), [read](/examples/render-read/), [focused](/examples/render-focused/), [tag](/examples/render-tag/) and the [request dialog](/examples/try-dialog/)
- [Try them on your own spec](/sandbox/), with nothing to install
- [Render styles and large specs](/docs/rapidoc/performance/render-modes/) in the docs
