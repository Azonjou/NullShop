from http import HTTPStatus

from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File, Form
from sqlalchemy import select, update, func, desc

from datetime import datetime

from sqlalchemy.orm import Session
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.status import HTTP_400_BAD_REQUEST

from app.auth import get_current_seller

from app.models.products import Product as ProductModel
from app.schemas import Product as ProductShema, ProductCreate, ProductList

from app.models.categories import Category as CategoryModel

from app.models.reviews import Review as ReviewModel
from app.schemas import Review as ReviewShema, ReviewCreate, ReviewList

from app.db_depends import get_async_db

from app.models.users import User as UserModel
from app.auth import get_current_seller

from pathlib import Path
import uuid

#Создаем маршрутизатор для товаров
router = APIRouter(
    prefix="/products",
    tags=["products"],
)

BASE_DIR = Path(__file__).resolve().parent.parent.parent
MEDIA_ROOT = BASE_DIR / "media" / "products"
MEDIA_ROOT.mkdir(parents=True, exist_ok=True)
ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_IMAGE_SIZE = 2 * 1024 * 1024

async def save_product_image(file: UploadFile) -> str:
    """
    Сохраняет изображение товара и возвращает относительный URL
    """
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only JPG, PNG or WebP are allowed")

    content = await file.read()
    if len(content) > MAX_IMAGE_SIZE:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Image is large")

    extension = Path(file.filename or "").suffix.lower() or ".jpg"
    file_name = f"{uuid.uuid4()}{extension}"
    file_path = MEDIA_ROOT / file_name
    file_path.write_bytes(content)

    return f"/media/products/{file_name}"

def remove_product_image(url: str | None) -> None:
    """
    Удаляет файл изображения, если он существует
    """
    if not url:
        return
    relative_path = url.lstrip("/")
    file_path = BASE_DIR / relative_path
    if file_path.exists():
        file_path.unlink()

@router.get("/", response_model=ProductList, status_code=status.HTTP_200_OK)
async def get_all_products(
        page: int = Query(1, ge=1),
        page_size: int = Query(20, ge=1, le=100),
        category_id: int | None = Query(None, description="ID категории для фильтрации"),
        search: str | None = Query(None, min_length=1, description="Поиск по названию товара"),
        min_price: float | None = Query(None, ge=0, description="Минимальная цена товара"),
        max_price: float | None = Query(None, ge=0, description="Максимальная цена товара"),
        in_stock: bool | None = Query(None, description="True - только товары в наличии, false - только без остатка"),
        seller_id: int | None = Query(None, description="ID продавца для фильтрации"),
        created_at: datetime | None = Query(None, description="Дата и время создания товара"),
        updated_at: datetime | None = Query(None, description="Дата и время последнего изменения товара"),
        db: AsyncSession = Depends(get_async_db)):
    """
    Возвращаем список всех товаров
    """
    # Проверка логики in_price <- max_price
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="min_price не омжет быть больше max_price"
        )

    #Формируем список фильтров
    filters = [ProductModel.is_active == True]

    if category_id is not None:
        filters.append(ProductModel.category_id == category_id)
    if min_price is not None:
        filters.append(ProductModel.price >= min_price)
    if max_price is not None:
        filters.append(ProductModel.price <= max_price)
    if in_stock is not None:
        filters.append(ProductModel.stock > 0 if in_stock else ProductModel.stock == 0)
    if seller_id is not None:
        filters.append(ProductModel.seller_id == seller_id)
    if created_at is not None:
        filters.append(ProductModel.created_at == created_at)
    if updated_at is not None:
        filters.append(ProductModel.updated_at == updated_at)


    total_stmt = select(func.count()).select_from(ProductModel).where(*filters)

    rank_col = None
    if search is not None:
        search_value = search.strip()
        if search_value:
            # Эта функция преобразует обычный поисковый запрос (похожий на запрос в поисковых системах, таких как Google) в объект типа tsquery, подходящий для PostgreSQL.
            ts_query = func.websearch_to_tsquery('english', search_value)
            # В этом коде мы общаемся к полю ProductModel.tsv, которое хранит предварительно обработанный текст для быстрого поиска (токенизирован (разбит на слова),
            # лемматизирован (приведен к базовой форме слов), нормализован (убраны стоп-слова, приведена к нижнему регистру),
            # сохранены позиции слов для ранжирования).
            filters.append(ProductModel.tsv.op('@@')(ts_query))
            # Ранг с "coverage density" (ts_rank_cd) устойчивее к длинным текстам
            rank_col = func.ts_rank_cd(ProductModel.tsv, ts_query).label('rank')
            # total с учетом полнотекстового фильтра
            total_stmt = select(func.count()).select_from(ProductModel).where(*filters)

    total = await db.scalar(total_stmt) or 0

    # Основной запрос (если есть поиск - добавим ранг в выборку и сортировку)
    if rank_col is not None:
        products_stmt = (
            select(ProductModel)
            .where(*filters)
            .order_by(desc(rank_col), ProductModel.id)
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        result = await db.execute(products_stmt)
        rows = result.all()
        items = [row[0] for row in rows]
    else:
        products_stmt = (
            select(ProductModel)
            .where(*filters)
            .order_by(ProductModel.id)
            .offset((page-1) * page_size)
            .limit(page_size)
        )
        items = (await db.scalars(products_stmt)).all()

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }

@router.post("/", response_model=ProductShema, status_code=status.HTTP_201_CREATED)
async def create_product(
        product: ProductCreate = Depends(ProductCreate.as_form),
        image: UploadFile | None = File(None),
        db: AsyncSession = Depends(get_async_db),
        current_user: UserModel = Depends(get_current_seller)
):
    """
    Создает новый товар, привязанный к текущему продавцу (только для 'seller')
    """
    category_result = await db.scalars(
        select(CategoryModel).where(
            CategoryModel.id == product.category_id,
            CategoryModel.is_active == True
        )
    )
    if not category_result.first():
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="Category not found or inactive")

    #Сохранение изображения
    image_url = await save_product_image(image) if image else None

    #Создание товара
    db_product = ProductModel(
        **product.model_dump(),
        seller_id=current_user.id,
        image_url=image_url,
    )

    db.add(db_product)
    await db.commit()
    await db.refresh(db_product)
    return db_product


@router.get("/category/{category_id}", response_model=list[ProductShema], status_code=status.HTTP_200_OK)
async def get_products_by_category(category_id: int, db: AsyncSession = Depends(get_async_db)):
    """Возвращает список товаров в указанной категории по её ID"""
    status_category = select(CategoryModel).where(
        CategoryModel.id == category_id,
        CategoryModel.is_active == True
    )
    result = await db.scalars(status_category)
    stmt = result.first()

    if stmt is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Category not found or inactive")

    stmt_product = select(ProductModel).where(ProductModel.is_active == True, ProductModel.category_id == category_id)
    result_st = await db.scalars(stmt_product)
    db_product = result_st.all()
    return db_product

@router.get("/{product_id}", response_model=ProductShema, status_code=status.HTTP_200_OK)
async def get_product(product_id: int, db: AsyncSession = Depends(get_async_db)):
    """Возвращает детальную информацию о товаре по его ID"""
    status_product = select(ProductModel).where(
        ProductModel.id == product_id,
        ProductModel.is_active == True
    )

    result = await db.scalars(status_product)
    db_product = result.first()

    if db_product is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Product not found or inactive")

    status_category = select(CategoryModel).where(
        CategoryModel.id == db_product.category_id,
        CategoryModel.is_active == True
    )

    result_st = await db.scalars(status_category)
    stmt = result_st.first()

    if stmt is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Category not found or inactive")

    return db_product

@router.put("/{product_id}", response_model=ProductShema, status_code=status.HTTP_200_OK)
async def update_product(product_id: int,
                         product: ProductCreate = Depends(ProductCreate.as_form),
                         image: UploadFile | None = File(None),
                         db: AsyncSession = Depends(get_async_db),
                         current_user: UserModel = Depends(get_current_seller)
):
    """Обновляет товар по его ID"""
    put_status_product = select(ProductModel).where(
        ProductModel.id == product_id,
        ProductModel.is_active == True
    )

    result = await db.scalars(put_status_product)
    db_product = result.first()

    if db_product is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Product not found or inactive")
    if db_product.seller_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only update your own products")

    if product.category_id is not None:
        status_category = select(CategoryModel).where(
            CategoryModel.id == product.category_id,
            CategoryModel.is_active == True
        )

        result_st = await db.scalars(status_category)
        stmt = result_st.first()

        if stmt is None:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="Category not found or inactive")

    update_data = product.model_dump(exclude_unset=True)
    await db.execute(
        update(ProductModel).where(
            ProductModel.id == product_id
        ).values(**update_data, updated_at = datetime.now())
    )

    if image:
        remove_product_image(db_product)
        db_product.image_url = await save_product_image(image)

    await db.commit()
    await db.refresh(db_product)
    return db_product


@router.delete("/{product_id}", status_code=status.HTTP_200_OK)
async def delete_product(product_id: int, db: AsyncSession = Depends(get_async_db), current_user: UserModel = Depends(get_current_seller)):
    """Удаляет товар по его ID"""
    stmt = select(ProductModel).where(
        ProductModel.id == product_id,
        ProductModel.is_active == True
    )
    result = await db.scalars(stmt)
    db_product = result.first()

    if db_product is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Product not found or inactive")
    if db_product.seller_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only update your own products")

    remove_product_image(db_product.image_url)

    await db.execute(
        update(ProductModel).where(
            ProductModel.id == product_id
        ).values(image_url=None, is_active=False)
    )
    await db.commit()
    await db.refresh(db_product)
    return {"status": "success", "message": "Product marked as inactive"}

#Экзамен
@router.get("/{product_id}/reviews", response_model=ReviewList, status_code=status.HTTP_200_OK)
async def get_reviews_product(product_id: int,
                              page: int = Query(1, ge=1),
                              page_size: int = Query(10, ge=1),
                              db: AsyncSession = Depends(get_async_db)):
    """
    Получение всех активных отзывов конкретного товара по id
    :param product_id:
    :param page:
    :param page_size:
    :param db:
    :return:
    """

    total_stmt = select(func.count()).select_from(ReviewModel).where(ReviewModel.product_id == product_id, ReviewModel.is_active == True)
    total = await db.scalar(total_stmt) or 0

    reviews_stmt = (
        select(ReviewModel)
        .where(ReviewModel.product_id == product_id, ReviewModel.is_active == True)
        .order_by(ReviewModel.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )

    items = (await db.scalars(reviews_stmt)).all()

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size
    }
