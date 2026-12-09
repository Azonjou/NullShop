from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import delete, select
from sqlalchemy.orm import selectinload

from app.auth import get_current_user
from app.db_depends import get_async_db
from app.models.products import Product as ProductModel
from app.models.users import User as UserModel
from app.models.wishlist_items import WishlistItem as WishlistItemModel

from app.schemas import (
    Wishlist as WishlistSchema,
    WishlistItem as WishlistItemSchema,
    WishlistItemCreate
)

router = APIRouter(
    prefix="/wishlist",
    tags=["wishlist"],
)

async def _ensure_product_available(db: AsyncSession, product_id: int) -> None:
    check_product = await db.scalars(
        select(ProductModel).where(
            ProductModel.id == product_id,
            ProductModel.is_active == True
        )
    )

    if check_product.first() is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product with id {product_id} was not found or inactive"
        )

@router.get("/", response_model=WishlistSchema, status_code=status.HTTP_200_OK)
async def get_wishlist(
        db: AsyncSession = Depends(get_async_db),
        current_user: UserModel = Depends(get_current_user)
):
    result = await db.scalars(
        select(WishlistItemModel)
        .options(selectinload(WishlistItemModel.product))
        .where(
            WishlistItemModel.user_id == current_user.id
        )
        .order_by(WishlistItemModel.id)
    )

    items = result.all()
    total_quantity = len(items)

    return WishlistSchema(
        user_id=current_user.id,
        items=items,
        total_quantity=total_quantity,
    )
