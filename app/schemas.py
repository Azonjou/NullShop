from typing import Annotated

from fastapi import Form
from pydantic import BaseModel, Field, ConfigDict, EmailStr, field_serializer
from decimal import Decimal
from datetime import datetime

class RefreshTokenRequest(BaseModel):
    refresh_token: str

class ChangePasswordRequest(BaseModel):
    old_password: str = Field(min_length=8, description="Пароль (минимум 8 символов)")
    new_password: str = Field(min_length=8, description="Пароль (минимум 8 символов)")

class CategoryCreate(BaseModel):
    """
    Модель для создания и обновления категории.
    Используется в POST и PUT запросах.
    """
    name: str = Field(
        ...,
        min_length=3,
        max_length=50,
        description="Название категории (3-50 символов)"
    )

    parent_id: int | None = Field(
        None,
        description="ID родительской категории, если есть"
    )

class Category(BaseModel):
    """
    Модель для ответа с данными категории.
    Используется в GET-запросах.
    """
    id: int = Field(
        ...,
        description="Уникальный идентификатор категории"
    )
    name: str = Field(
        ...,
        description="Название категории"
    )
    parent_id: int | None = Field(
        None,
        description="ID родительской категории, если есть"
    )
    is_active: bool = Field(
        ...,
        description="Активность категории"
    )
    model_config = ConfigDict(from_attributes=True)

class ProductCreate(BaseModel):
    """
    Модель для создания и обновления товара.
    Используется в POST и PUT запросах.
    """
    name: str = Field(
        ...,
        min_length=3,
        max_length=100,
        description="Название товара (3-100 символов)"
    )
    description: str | None = Field(
        None,
        max_length=500,
        description="Описание товара (до 500 символов)"
    )
    price: Decimal = Field(
        ...,
        gt=0,
        description="Цена товара (больше 0)",
        decimal_places=2,
    )
    stock: int = Field(
        ...,
        ge=0,
        description="Количество товара на складе (0 или больше)"
    )
    category_id: int = Field(
        ...,
        description="ID категории, к которой относится товар"
    )

    @classmethod
    def as_form(
            cls,
            name: Annotated[str, Form(...)],
            price: Annotated[Decimal, Form(...)],
            stock: Annotated[int, Form(...)],
            category_id: Annotated[int, Form(...)],
            description: Annotated[str | None, Form(...)] = None,
                ) -> "ProductCreate":
        return cls(
            name=name,
            description=description,
            price=price,
            stock=stock,
            category_id=category_id,
        )

class Product(BaseModel):
    """
    Модель для ответа с данными товара.
    Используется в GET-запросах.
    """
    id: int = Field(
        ...,
        description="Уникальный идентификатор товара"
    )
    name: str = Field(
        ...,
        description="Название товара"
    )
    description: str | None = Field(
        None,
        description="Описание товара"
    )
    price: Decimal = Field(
        ...,
        description="Цена товара в рублях",
        gt=0,
        decimal_places=2
    )
    image_url: str | None = Field(
        None,
        description="URL изображения товара"
    )
    stock: int = Field(
        ...,
        description="Количество товара на складе"
    )
    category_id: int = Field(
        ...,
        description="ID категории"
    )
    rating: float = Field(
        ge=0.0,
        le=5.0,
        description="Количество звезд в ГТА"
    )
    is_active: bool = Field(
        ...,
        description="Активность товара"
    )
    created_at: datetime = Field(
        ...,
        description="Дата и время создания товара"
    )
    updated_at: datetime = Field(
        ...,
        description="Дата и время последнего обновления товара"
    )

    model_config = ConfigDict(from_attributes=True)

    @field_serializer("created_at", "updated_at")
    def serialize_datetime(self, dt: datetime | None) -> str | None:
        if dt is None:
            return None
        return dt.strftime("%Y.%m.%d %H:%M:%S")

class ProductList(BaseModel):
    """
    Список пагинации для товаров
    """
    items: list[Product] = Field(description="Товары для текущей страницы")
    total: int = Field(ge=0, description="Общее количество товаров")
    page: int = Field(ge=1, description="Номер текущей страницы")
    page_size: int = Field(ge=1, description="Количество элкементов на странице")

    model_config = ConfigDict(from_attributes=True)

class UserCreate(BaseModel):
    email: EmailStr = Field(
        description="Email пользователя"
    )
    password: str = Field(
        min_length=8,
        description="Пароль (минимум 8 символов)"
    )
    role: str = Field(
        default="buyer",
        pattern="^(buyer|seller|admin)$",
        description="Роль: 'buyer' or 'seller'"
    )

class User(BaseModel):
    id: int
    email: EmailStr
    is_active: bool
    role: str
    model_config = ConfigDict(from_attributes=True)

class Review(BaseModel):
    id: int = Field(
        ...,
        description="Уникальный идентификатор ID отзыва"
    )
    user_id: int = Field(
        ...,
        description="ID пользователя"
    )
    product_id: int = Field(
        ...,
        description="ID продукта"
    )
    comment: str | None = Field(
        default=None,
        max_length=500,
        description="Сам текст отзыва"
    )
    comment_date: datetime = Field(
        ...,
        description="Дата и время создания"
    )
    grade: int = Field(
        ge=1,
        le=5,
        description="Количество звезд в ГТА"
    )
    is_active: bool = Field(
        ...,
        description="Статут отзыва"
    )

    model_config = ConfigDict(from_attributes=True)

class ReviewCreate(BaseModel):
    comment: str | None = Field(
        default=None,
        max_length=500,
        description="Сам текст отзыва"
    )
    product_id: int = Field(
        ...,
        description="ID продукта"
    )
    grade: int = Field(
        ge=1,
        le=5,
        description="Количество звезд в ГТА"
    )

class ReviewList(BaseModel):
    items: list[Review] = Field(description="Список возвращаемых отзывов")
    total: int = Field(ge=0, description="Общее количество отзывов товара")
    page: int = Field(ge=1, description="Текущая страница")
    page_size: int = Field(ge=1, description="Количество отзывов на одной странице")

    model_config = ConfigDict(from_attributes=True)

class CartItemBase(BaseModel):
    product_id: int = Field(description="ID товара")
    quantity: int = Field(ge=1, description="Количество товара")

class CartItemCreate(CartItemBase):
    """Модель для добавления нового товара в корзину."""
    pass

class CartItemUpdate(BaseModel):
    """Модель для обновления количества товара в корзине"""
    quantity: int = Field(..., ge=1, description="Новое количество товара")

class CartItem(BaseModel):
    """Товар в корзине с данными продукта"""
    id: int = Field(..., description="ID позиции корзины")
    quantity: int = Field(..., ge=1, description="Количество товара")
    product: Product = Field(..., description="Информация о товаре")

    model_config = ConfigDict(from_attributes=True)

class Cart(BaseModel):
    """Полная информация о корзине пользователя"""
    user_id: int = Field(..., description="ID пользователя")
    items: list[CartItem] = Field(default_factory=list, description="Содержимое корзины")
    total_quantity: int = Field(..., ge=0, description="Общее количество товаров")
    total_price: Decimal = Field(..., ge=0, description="Общая стоимость товаров")

    model_config = ConfigDict(from_attributes=True)

class OrderItem(BaseModel):
    id: int = Field(..., description="ID позиции заказа")
    product_id: int = Field(..., description="ID товара")
    quantity: int = Field(..., ge=1, description="Количество")
    unit_price: Decimal = Field(..., ge=0, description="Цена за единицу на момент покупки")
    total_price: Decimal = Field(..., ge=0, description="Сумма по позиции")
    product: Product | None = Field(None, description="Полная информация о товаре")

    model_config = ConfigDict(from_attributes=True)

class Order(BaseModel):
    id: int = Field(..., description="ID заказа")
    user_id: int = Field(..., description="ID пользователя")
    status: str = Field(..., description="Текущий статус заказа")
    total_amount: Decimal = Field(..., ge=0, description="Общая стоимость")
    created_at: datetime = Field(..., description="Когда заказ был создан")
    updated_at: datetime | None = Field(None, description="Когда последний раз обновлялся")
    items: list[OrderItem] = Field(default_factory=list, description="Список позиций")

    model_config = ConfigDict(from_attributes=True)

class OrderList(BaseModel):
    items: list[Order] = Field(..., description="Заказы на текущей странице")
    total: int = Field(ge=0, description="Общее количество заказов")
    page: int = Field(ge=1, description="Текущая страницы")
    page_size: int = Field(ge=1, description="Размер страницы")

    model_config = ConfigDict(from_attributes=True)

class WishlistItemBase(BaseModel):
    product_id: int = Field(..., description="ID товара")

class WishlistItemCreate(WishlistItemBase):
    pass

class WishlistItem(BaseModel):
    id: int = Field(..., description="ID позиции товара")
    product: Product = Field(..., description="Информация о товаре")

    model_config = ConfigDict(from_attributes=True)

class Wishlist(BaseModel):
    user_id: int = Field(..., description="ID пользователя")
    items: list[WishlistItem] = Field(default_factory=list, description="Содержимое корзины")
    total_quantity: int = Field(..., ge=0, description="Общее количество товаров")

    model_config = ConfigDict(from_attributes=True)


























