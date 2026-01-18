from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import jwt
import bcrypt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT settings
JWT_SECRET = os.environ.get('JWT_SECRET', 'cleancare-store-secret-key-2024')
JWT_ALGORITHM = "HS256"

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# =============== MODELS ===============

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    phone: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    phone: Optional[str] = None
    is_admin: bool = False

class ProductCreate(BaseModel):
    name: str
    description: str
    price: float
    category: str  # cleaning, lifecare, skincare
    image_url: str
    stock: int = 100
    featured: bool = False

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    category: Optional[str] = None
    image_url: Optional[str] = None
    stock: Optional[int] = None
    featured: Optional[bool] = None

class Product(BaseModel):
    id: str
    name: str
    description: str
    price: float
    category: str
    image_url: str
    stock: int
    featured: bool
    created_at: str

class CartItem(BaseModel):
    product_id: str
    quantity: int

class CartItemUpdate(BaseModel):
    quantity: int

class DeliveryInfo(BaseModel):
    full_name: str
    phone: str
    address: str
    city: str
    postal_code: str
    notes: Optional[str] = None

class OrderCreate(BaseModel):
    delivery_info: DeliveryInfo
    delivery_fee: float

class OrderResponse(BaseModel):
    id: str
    user_id: str
    items: List[dict]
    delivery_info: dict
    delivery_fee: float
    subtotal: float
    total: float
    status: str
    payment_status: str
    bank_details: dict
    created_at: str

# =============== HELPERS ===============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def create_token(user_id: str, is_admin: bool = False) -> str:
    payload = {
        "user_id": user_id,
        "is_admin": is_admin,
        "exp": datetime.now(timezone.utc).timestamp() + 86400 * 7  # 7 days
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_admin_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    user = await get_current_user(credentials)
    if not user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

# =============== AUTH ROUTES ===============

@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user = {
        "id": user_id,
        "email": user_data.email,
        "password": hash_password(user_data.password),
        "name": user_data.name,
        "phone": user_data.phone,
        "is_admin": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user)
    
    token = create_token(user_id)
    return {
        "token": token,
        "user": {
            "id": user_id,
            "email": user_data.email,
            "name": user_data.name,
            "phone": user_data.phone,
            "is_admin": False
        }
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"], user.get("is_admin", False))
    return {
        "token": token,
        "user": {
            "id": user["id"],
            "email": user["email"],
            "name": user["name"],
            "phone": user.get("phone"),
            "is_admin": user.get("is_admin", False)
        }
    }

@api_router.get("/auth/me")
async def get_me(user: dict = Depends(get_current_user)):
    return {
        "id": user["id"],
        "email": user["email"],
        "name": user["name"],
        "phone": user.get("phone"),
        "is_admin": user.get("is_admin", False)
    }

# =============== PRODUCT ROUTES ===============

@api_router.get("/products")
async def get_products(
    category: Optional[str] = None,
    search: Optional[str] = None,
    featured: Optional[bool] = None
):
    query = {}
    if category:
        query["category"] = category
    if featured is not None:
        query["featured"] = featured
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}}
        ]
    
    products = await db.products.find(query, {"_id": 0}).to_list(100)
    return products

@api_router.get("/products/{product_id}")
async def get_product(product_id: str):
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@api_router.post("/admin/products")
async def create_product(product: ProductCreate, admin: dict = Depends(get_admin_user)):
    product_id = str(uuid.uuid4())
    product_data = {
        "id": product_id,
        **product.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.products.insert_one(product_data)
    if "_id" in product_data:
        del product_data["_id"]
    return product_data

@api_router.put("/admin/products/{product_id}")
async def update_product(product_id: str, update: ProductUpdate, admin: dict = Depends(get_admin_user)):
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No update data provided")
    
    result = await db.products.update_one({"id": product_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    return product

@api_router.delete("/admin/products/{product_id}")
async def delete_product(product_id: str, admin: dict = Depends(get_admin_user)):
    result = await db.products.delete_one({"id": product_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"message": "Product deleted"}

# =============== CART ROUTES ===============

@api_router.get("/cart")
async def get_cart(user: dict = Depends(get_current_user)):
    cart = await db.carts.find_one({"user_id": user["id"]}, {"_id": 0})
    if not cart:
        return {"user_id": user["id"], "items": [], "total": 0}
    
    # Populate product details
    items_with_details = []
    total = 0
    for item in cart.get("items", []):
        product = await db.products.find_one({"id": item["product_id"]}, {"_id": 0})
        if product:
            item_total = product["price"] * item["quantity"]
            items_with_details.append({
                **item,
                "product": product,
                "item_total": item_total
            })
            total += item_total
    
    return {"user_id": user["id"], "items": items_with_details, "total": total}

@api_router.post("/cart/add")
async def add_to_cart(item: CartItem, user: dict = Depends(get_current_user)):
    product = await db.products.find_one({"id": item.product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    if product["stock"] < item.quantity:
        raise HTTPException(status_code=400, detail="Insufficient stock")
    
    cart = await db.carts.find_one({"user_id": user["id"]})
    if not cart:
        cart = {"user_id": user["id"], "items": []}
        await db.carts.insert_one(cart)
    
    # Check if product already in cart
    existing_item = next((i for i in cart.get("items", []) if i["product_id"] == item.product_id), None)
    if existing_item:
        existing_item["quantity"] += item.quantity
        await db.carts.update_one(
            {"user_id": user["id"], "items.product_id": item.product_id},
            {"$set": {"items.$.quantity": existing_item["quantity"]}}
        )
    else:
        await db.carts.update_one(
            {"user_id": user["id"]},
            {"$push": {"items": {"product_id": item.product_id, "quantity": item.quantity}}}
        )
    
    return await get_cart(user)

@api_router.put("/cart/{product_id}")
async def update_cart_item(product_id: str, update: CartItemUpdate, user: dict = Depends(get_current_user)):
    if update.quantity <= 0:
        return await remove_from_cart(product_id, user)
    
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if product and product["stock"] < update.quantity:
        raise HTTPException(status_code=400, detail="Insufficient stock")
    
    await db.carts.update_one(
        {"user_id": user["id"], "items.product_id": product_id},
        {"$set": {"items.$.quantity": update.quantity}}
    )
    return await get_cart(user)

@api_router.delete("/cart/{product_id}")
async def remove_from_cart(product_id: str, user: dict = Depends(get_current_user)):
    await db.carts.update_one(
        {"user_id": user["id"]},
        {"$pull": {"items": {"product_id": product_id}}}
    )
    return await get_cart(user)

@api_router.delete("/cart")
async def clear_cart(user: dict = Depends(get_current_user)):
    await db.carts.update_one({"user_id": user["id"]}, {"$set": {"items": []}})
    return {"message": "Cart cleared"}

# =============== ORDER ROUTES ===============

BANK_DETAILS = {
    "bank_name": "National Bank",
    "account_name": "Octavia Skincare Beauty Products",
    "account_number": "1234567890",
    "branch_code": "001",
    "reference_prefix": "OB"
}

@api_router.post("/orders")
async def create_order(order_data: OrderCreate, user: dict = Depends(get_current_user)):
    cart = await db.carts.find_one({"user_id": user["id"]}, {"_id": 0})
    if not cart or not cart.get("items"):
        raise HTTPException(status_code=400, detail="Cart is empty")
    
    # Calculate totals and validate stock
    items = []
    subtotal = 0
    for item in cart["items"]:
        product = await db.products.find_one({"id": item["product_id"]}, {"_id": 0})
        if not product:
            raise HTTPException(status_code=400, detail=f"Product {item['product_id']} not found")
        if product["stock"] < item["quantity"]:
            raise HTTPException(status_code=400, detail=f"Insufficient stock for {product['name']}")
        
        item_total = product["price"] * item["quantity"]
        items.append({
            "product_id": item["product_id"],
            "name": product["name"],
            "price": product["price"],
            "quantity": item["quantity"],
            "image_url": product["image_url"],
            "item_total": item_total
        })
        subtotal += item_total
        
        # Update stock
        await db.products.update_one(
            {"id": item["product_id"]},
            {"$inc": {"stock": -item["quantity"]}}
        )
    
    order_id = str(uuid.uuid4())[:8].upper()
    order = {
        "id": order_id,
        "user_id": user["id"],
        "items": items,
        "delivery_info": order_data.delivery_info.model_dump(),
        "delivery_fee": order_data.delivery_fee,
        "subtotal": subtotal,
        "total": subtotal + order_data.delivery_fee,
        "status": "pending",
        "payment_status": "awaiting_payment",
        "bank_details": {
            **BANK_DETAILS,
            "reference": f"{BANK_DETAILS['reference_prefix']}-{order_id}"
        },
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.orders.insert_one(order)
    
    # Clear cart
    await db.carts.update_one({"user_id": user["id"]}, {"$set": {"items": []}})
    
    if "_id" in order:
        del order["_id"]
    return order

@api_router.get("/orders")
async def get_user_orders(user: dict = Depends(get_current_user)):
    orders = await db.orders.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return orders

@api_router.get("/orders/{order_id}")
async def get_order(order_id: str, user: dict = Depends(get_current_user)):
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order["user_id"] != user["id"] and not user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Access denied")
    return order

# =============== ADMIN ORDER ROUTES ===============

@api_router.get("/admin/orders")
async def get_all_orders(
    status: Optional[str] = None,
    payment_status: Optional[str] = None,
    admin: dict = Depends(get_admin_user)
):
    query = {}
    if status:
        query["status"] = status
    if payment_status:
        query["payment_status"] = payment_status
    
    orders = await db.orders.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    return orders

@api_router.put("/admin/orders/{order_id}")
async def update_order_status(
    order_id: str,
    status: Optional[str] = None,
    payment_status: Optional[str] = None,
    admin: dict = Depends(get_admin_user)
):
    update_data = {}
    if status:
        update_data["status"] = status
    if payment_status:
        update_data["payment_status"] = payment_status
    
    if not update_data:
        raise HTTPException(status_code=400, detail="No update data provided")
    
    result = await db.orders.update_one({"id": order_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Order not found")
    
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    return order

# =============== ADMIN STATS ===============

@api_router.get("/admin/stats")
async def get_admin_stats(admin: dict = Depends(get_admin_user)):
    total_orders = await db.orders.count_documents({})
    pending_orders = await db.orders.count_documents({"status": "pending"})
    total_products = await db.products.count_documents({})
    total_users = await db.users.count_documents({})
    
    # Calculate revenue
    orders = await db.orders.find({"payment_status": "paid"}, {"_id": 0, "total": 1}).to_list(1000)
    total_revenue = sum(o.get("total", 0) for o in orders)
    
    return {
        "total_orders": total_orders,
        "pending_orders": pending_orders,
        "total_products": total_products,
        "total_users": total_users,
        "total_revenue": total_revenue
    }

# =============== DELIVERY FEE ===============

DELIVERY_FEES = {
    "standard": 5.00,
    "express": 15.00,
    "free_threshold": 50.00
}

@api_router.get("/delivery-fees")
async def get_delivery_fees():
    return DELIVERY_FEES

# =============== SEED DATA ===============

@api_router.post("/seed")
async def seed_database():
    # Check if already seeded
    existing = await db.products.count_documents({})
    if existing > 0:
        return {"message": "Database already seeded"}
    
    products = [
        # Cleaning
        {"id": str(uuid.uuid4()), "name": "EcoClean All-Purpose Spray", "description": "Powerful plant-based cleaning for all surfaces. Safe for family and pets.", "price": 12.99, "category": "cleaning", "image_url": "https://images.unsplash.com/photo-1576834976341-53b1b975c6f9?w=500", "stock": 100, "featured": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Natural Dish Soap", "description": "Gentle on hands, tough on grease. Biodegradable formula.", "price": 8.99, "category": "cleaning", "image_url": "https://images.unsplash.com/photo-1705959313477-e82abedc22f6?w=500", "stock": 150, "featured": False, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Lavender Floor Cleaner", "description": "Leaves floors sparkling with a calming lavender scent.", "price": 14.99, "category": "cleaning", "image_url": "https://images.unsplash.com/photo-1563453392212-326f5e854473?w=500", "stock": 80, "featured": False, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Glass & Mirror Cleaner", "description": "Streak-free shine for all glass surfaces.", "price": 9.99, "category": "cleaning", "image_url": "https://images.unsplash.com/photo-1585421514738-01798e348b17?w=500", "stock": 120, "featured": True, "created_at": datetime.now(timezone.utc).isoformat()},
        
        # Skincare
        {"id": str(uuid.uuid4()), "name": "Hydrating Face Serum", "description": "Deep moisture with hyaluronic acid and vitamin E.", "price": 34.99, "category": "skincare", "image_url": "https://images.unsplash.com/photo-1677735476292-0fc57ab097b2?w=500", "stock": 60, "featured": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Organic Soap Bar Set", "description": "Handcrafted with natural oils. Set of 3 bars.", "price": 18.99, "category": "skincare", "image_url": "https://images.unsplash.com/photo-1607006555318-a9f8a1aa0a9a?w=500", "stock": 90, "featured": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Gentle Face Cleanser", "description": "Removes impurities without drying skin.", "price": 22.99, "category": "skincare", "image_url": "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500", "stock": 75, "featured": False, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Night Repair Cream", "description": "Restore and rejuvenate while you sleep.", "price": 42.99, "category": "skincare", "image_url": "https://images.unsplash.com/photo-1570194065650-d99fb4b38b17?w=500", "stock": 45, "featured": False, "created_at": datetime.now(timezone.utc).isoformat()},
        
        # Life Care
        {"id": str(uuid.uuid4()), "name": "Bamboo Toothbrush Set", "description": "Eco-friendly bamboo handles. Pack of 4.", "price": 12.99, "category": "lifecare", "image_url": "https://images.unsplash.com/photo-1601546101711-958d96b336bc?w=500", "stock": 200, "featured": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Natural Deodorant", "description": "24-hour protection with no aluminum.", "price": 14.99, "category": "lifecare", "image_url": "https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?w=500", "stock": 110, "featured": False, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Organic Shampoo Bar", "description": "Zero-waste hair care. Lasts 80+ washes.", "price": 16.99, "category": "lifecare", "image_url": "https://images.unsplash.com/photo-1608181831688-3e4e3d075e7d?w=500", "stock": 85, "featured": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Cotton Rounds (Reusable)", "description": "Washable makeup remover pads. Set of 16.", "price": 19.99, "category": "lifecare", "image_url": "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=500", "stock": 70, "featured": False, "created_at": datetime.now(timezone.utc).isoformat()},
    ]
    
    await db.products.insert_many(products)
    
    # Create admin user
    admin_exists = await db.users.find_one({"email": "admin@cleancare.com"})
    if not admin_exists:
        admin_user = {
            "id": str(uuid.uuid4()),
            "email": "admin@cleancare.com",
            "password": hash_password("admin123"),
            "name": "Admin",
            "phone": "1234567890",
            "is_admin": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(admin_user)
    
    return {"message": "Database seeded successfully"}

@api_router.get("/")
async def root():
    return {"message": "Octavia Skincare Beauty Products API"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
