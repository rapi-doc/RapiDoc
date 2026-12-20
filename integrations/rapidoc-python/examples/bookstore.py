"""A FastAPI app with Swagger UI at /docs and RapiDoc at /reference, to compare the two.

uvicorn examples.bookstore:app --port 4404  →  http://localhost:4404/docs and /reference

scripts/screenshots.mjs takes the README's pictures from it.
"""

from datetime import date
from enum import Enum

from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel, Field

from rapidoc.fastapi import setup_rapidoc

app = FastAPI(
    title="Bookstore API",
    version="2.4.0",
    description="Browse the catalogue, manage orders and keep track of stock.",
    openapi_tags=[
        {"name": "Books", "description": "The catalogue"},
        {"name": "Orders", "description": "Orders and their status"},
        {"name": "Authors", "description": "Who wrote what"},
    ],
)


class Genre(str, Enum):
    fiction = "fiction"
    science = "science"
    history = "history"
    children = "children"


class Author(BaseModel):
    id: int = Field(examples=[7])
    name: str = Field(examples=["Ursula K. Le Guin"])
    born: date | None = Field(None, examples=["1929-10-21"])


class BookIn(BaseModel):
    title: str = Field(min_length=1, max_length=200, examples=["The Dispossessed"])
    isbn: str = Field(pattern=r"^\d{13}$", description="ISBN-13, digits only", examples=["9780061054884"])
    author_id: int = Field(examples=[7])
    genre: Genre
    price: float = Field(gt=0, description="Price in USD", examples=[15.99])
    tags: list[str] = Field(default_factory=list, examples=[["classic", "sci-fi"]])


class Book(BookIn):
    id: int = Field(examples=[42])
    in_stock: int = Field(ge=0, description="Copies in the warehouse", examples=[12])


class OrderLine(BaseModel):
    book_id: int = Field(examples=[42])
    quantity: int = Field(ge=1, le=50, examples=[2])


class Address(BaseModel):
    name: str = Field(examples=["Jane Doe"])
    street: str = Field(examples=["12 Market St"])
    city: str = Field(examples=["Springfield"])
    postcode: str = Field(examples=["12345"])
    country: str = Field(min_length=2, max_length=2, description="ISO 3166 code", examples=["US"])


class OrderStatus(str, Enum):
    pending = "pending"
    paid = "paid"
    shipped = "shipped"
    cancelled = "cancelled"


class OrderIn(BaseModel):
    lines: list[OrderLine] = Field(min_length=1)
    ship_to: Address
    gift_message: str | None = Field(None, max_length=500, examples=["Happy birthday!"])


class Order(OrderIn):
    id: int = Field(examples=[1001])
    status: OrderStatus
    total: float = Field(examples=[31.98])


BOOKS = {
    42: Book(
        id=42,
        title="The Dispossessed",
        isbn="9780061054884",
        author_id=7,
        genre=Genre.fiction,
        price=15.99,
        tags=["classic", "sci-fi"],
        in_stock=12,
    )
}


@app.get("/books", tags=["Books"], summary="List books")
def list_books(
    genre: Genre | None = None,
    q: str | None = Query(None, description="Words in the title"),
    limit: int = Query(20, ge=1, le=100),
) -> list[Book]:
    """Books in the catalogue, newest first."""
    books = [b for b in BOOKS.values() if genre is None or b.genre == genre]
    return [b for b in books if not q or q.lower() in b.title.lower()][:limit]


@app.post("/books", tags=["Books"], summary="Add a book", status_code=201)
def add_book(book: BookIn) -> Book:
    new = Book(id=max(BOOKS) + 1, in_stock=0, **book.model_dump())
    BOOKS[new.id] = new
    return new


@app.get("/books/{book_id}", tags=["Books"], summary="Get a book")
def get_book(book_id: int) -> Book:
    if book_id not in BOOKS:
        raise HTTPException(404, "No such book")
    return BOOKS[book_id]


@app.delete("/books/{book_id}", tags=["Books"], summary="Remove a book", status_code=204)
def remove_book(book_id: int) -> None:
    BOOKS.pop(book_id, None)


@app.post("/orders", tags=["Orders"], summary="Place an order", status_code=201)
def place_order(order: OrderIn) -> Order:
    """Reserves the books and returns the order with its total."""
    total = sum(BOOKS[line.book_id].price * line.quantity for line in order.lines if line.book_id in BOOKS)
    return Order(id=1001, status=OrderStatus.pending, total=round(total, 2), **order.model_dump())


@app.get("/orders/{order_id}", tags=["Orders"], summary="Get an order")
def get_order(order_id: int) -> Order:
    raise HTTPException(404, "No such order")


@app.post("/orders/{order_id}/cancel", tags=["Orders"], summary="Cancel an order")
def cancel_order(order_id: int) -> Order:
    raise HTTPException(409, "The order has shipped")


@app.get("/authors/{author_id}", tags=["Authors"], summary="Get an author")
def get_author(author_id: int) -> Author:
    return Author(id=author_id, name="Ursula K. Le Guin", born=date(1929, 10, 21))


setup_rapidoc(app, ui_path="/reference")
