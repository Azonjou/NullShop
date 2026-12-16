from sqlalchemy import Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from sqlalchemy import ForeignKey, DateTime, func, UniqueConstraint

from datetime import datetime, timezone

from app.database import Base

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.models.users import User
    from app.models.products import Product

class WishlistItem(Base):
    __tablename__ = "wishlist_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    product_id: Mapped[int] = mapped_column(Integer, ForeignKey('products.id', ondelete='CASCADE'), nullable=False, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    user: Mapped["User"] = relationship("User", back_populates="wishlist_items")
    product: Mapped["Product"] = relationship("Product", back_populates="wishlist_items")

    __table_args__ = (
        UniqueConstraint("user_id", "product_id", name="uq_user_product_wishlist"),
    )