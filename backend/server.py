from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File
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
import base64

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT settings
JWT_SECRET = os.environ.get('JWT_SECRET', 'golden-ladies-jewellery-secret-2024')
JWT_ALGORITHM = "HS256"

app = FastAPI(title="Golden Ladies Jewellery API")
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# =============== MODELS ===============

# User Models
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    phone: Optional[str] = None
    referral_code: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    full_name: str
    phone: Optional[str] = None
    balance_zar: float = 0
    balance_usdt: float = 0
    total_invested: float = 0
    total_earnings: float = 0
    kyc_status: str = "pending"
    is_admin: bool = False
    referral_code: str
    referred_by: Optional[str] = None

# KYC Models
class KYCSubmit(BaseModel):
    id_type: str  # passport, national_id, drivers_license
    id_number: str
    id_front_image: str  # base64
    id_back_image: Optional[str] = None
    selfie_image: str  # base64

# Investment Plan Models
class InvestmentPlanCreate(BaseModel):
    name: str
    min_amount: float
    max_amount: float
    roi_percentage: float
    duration_days: int
    return_frequency: str  # daily, weekly, monthly
    capital_back: bool = True
    currency: str = "ZAR"  # ZAR or USDT
    featured: bool = False
    active: bool = True

class InvestmentPlanUpdate(BaseModel):
    name: Optional[str] = None
    min_amount: Optional[float] = None
    max_amount: Optional[float] = None
    roi_percentage: Optional[float] = None
    duration_days: Optional[int] = None
    return_frequency: Optional[str] = None
    capital_back: Optional[bool] = None
    currency: Optional[str] = None
    featured: Optional[bool] = None
    active: Optional[bool] = None

# Investment Models
class InvestmentCreate(BaseModel):
    plan_id: str
    amount: float
    currency: str = "ZAR"

# Deposit Models
class DepositCreate(BaseModel):
    amount: float
    currency: str  # ZAR or USDT
    payment_method: str  # bank_transfer, crypto_btc, crypto_usdt, crypto_eth, mobile_money
    transaction_reference: Optional[str] = None
    proof_image: Optional[str] = None  # base64

# Withdrawal Models
class WithdrawalCreate(BaseModel):
    amount: float
    currency: str  # ZAR or USDT
    payment_method: str
    wallet_address: Optional[str] = None  # for crypto
    bank_name: Optional[str] = None
    account_number: Optional[str] = None
    account_holder: Optional[str] = None

# Product Models (Gold Shop)
class ProductCreate(BaseModel):
    name: str
    description: str
    price: float
    currency: str = "ZAR"
    category: str  # rings, necklaces, earrings, bracelets, bars
    image_url: str
    stock: int = 100
    weight_grams: Optional[float] = None
    purity: Optional[str] = None  # 24K, 22K, 18K
    featured: bool = False

# =============== HELPERS ===============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def create_token(user_id: str, is_admin: bool = False) -> str:
    payload = {
        "user_id": user_id,
        "is_admin": is_admin,
        "exp": datetime.now(timezone.utc).timestamp() + 86400 * 7
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def generate_referral_code(name: str) -> str:
    return f"GL{name[:3].upper()}{uuid.uuid4().hex[:5].upper()}"

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0, "password": 0})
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
    referral_code = generate_referral_code(user_data.full_name)
    
    # Handle 4-level referral system with percentage bonuses
    referred_by = None
    referral_chain = []  # Track the referral chain for multi-level bonuses
    
    if user_data.referral_code:
        referrer = await db.users.find_one({"referral_code": user_data.referral_code})
        if referrer:
            referred_by = referrer["id"]
            
            # 4-Level Referral Bonus Percentages (applied when referred user invests)
            # Level 1: 6%, Level 2: 4%, Level 3: 2%, Level 4: 1%
            # Store referral chain for later bonus calculation
            
            # Update direct referrer count
            await db.users.update_one(
                {"id": referrer["id"]},
                {"$inc": {"referral_count": 1}}
            )
    
    user = {
        "id": user_id,
        "email": user_data.email,
        "password": hash_password(user_data.password),
        "full_name": user_data.full_name,
        "phone": user_data.phone,
        "balance_zar": 0,
        "balance_usdt": 0,
        "total_invested": 0,
        "total_earnings": 0,
        "total_withdrawn": 0,
        "referral_code": referral_code,
        "referred_by": referred_by,
        "referral_count": 0,
        "referral_earnings": 0,
        "kyc_status": "pending",
        "is_admin": False,
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user)
    
    token = create_token(user_id)
    return {
        "token": token,
        "user": {k: v for k, v in user.items() if k not in ["password", "_id"]}
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not user.get("is_active", True):
        raise HTTPException(status_code=403, detail="Account suspended")
    
    token = create_token(user["id"], user.get("is_admin", False))
    return {
        "token": token,
        "user": {k: v for k, v in user.items() if k not in ["password", "_id"]}
    }

@api_router.get("/auth/me")
async def get_me(user: dict = Depends(get_current_user)):
    return user

# =============== KYC ROUTES ===============

@api_router.post("/kyc/submit")
async def submit_kyc(kyc_data: KYCSubmit, user: dict = Depends(get_current_user)):
    if user.get("kyc_status") == "approved":
        raise HTTPException(status_code=400, detail="KYC already approved")
    
    kyc_id = str(uuid.uuid4())
    kyc = {
        "id": kyc_id,
        "user_id": user["id"],
        "id_type": kyc_data.id_type,
        "id_number": kyc_data.id_number,
        "id_front_image": kyc_data.id_front_image,
        "id_back_image": kyc_data.id_back_image,
        "selfie_image": kyc_data.selfie_image,
        "status": "pending",
        "submitted_at": datetime.now(timezone.utc).isoformat(),
        "reviewed_at": None,
        "reviewer_notes": None
    }
    await db.kyc_submissions.insert_one(kyc)
    await db.users.update_one({"id": user["id"]}, {"$set": {"kyc_status": "submitted"}})
    
    return {"message": "KYC submitted successfully", "kyc_id": kyc_id}

@api_router.get("/kyc/status")
async def get_kyc_status(user: dict = Depends(get_current_user)):
    kyc = await db.kyc_submissions.find_one({"user_id": user["id"]}, {"_id": 0, "id_front_image": 0, "id_back_image": 0, "selfie_image": 0})
    return {"kyc_status": user.get("kyc_status", "pending"), "submission": kyc}

# =============== INVESTMENT PLANS ROUTES ===============

@api_router.get("/plans")
async def get_investment_plans(active_only: bool = True):
    query = {"active": True} if active_only else {}
    plans = await db.investment_plans.find(query, {"_id": 0}).to_list(100)
    return plans

@api_router.get("/plans/{plan_id}")
async def get_investment_plan(plan_id: str):
    plan = await db.investment_plans.find_one({"id": plan_id}, {"_id": 0})
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    return plan

@api_router.post("/admin/plans")
async def create_investment_plan(plan: InvestmentPlanCreate, admin: dict = Depends(get_admin_user)):
    plan_id = str(uuid.uuid4())
    plan_data = {
        "id": plan_id,
        **plan.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.investment_plans.insert_one(plan_data)
    return {k: v for k, v in plan_data.items() if k != "_id"}

@api_router.put("/admin/plans/{plan_id}")
async def update_investment_plan(plan_id: str, update: InvestmentPlanUpdate, admin: dict = Depends(get_admin_user)):
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No update data")
    
    result = await db.investment_plans.update_one({"id": plan_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Plan not found")
    
    plan = await db.investment_plans.find_one({"id": plan_id}, {"_id": 0})
    return plan

@api_router.delete("/admin/plans/{plan_id}")
async def delete_investment_plan(plan_id: str, admin: dict = Depends(get_admin_user)):
    result = await db.investment_plans.delete_one({"id": plan_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Plan not found")
    return {"message": "Plan deleted"}

# =============== INVESTMENTS ROUTES ===============

# 4-Level Referral Bonus Percentages
REFERRAL_BONUS_PERCENTAGES = {
    1: 6,   # Level 1: 6%
    2: 4,   # Level 2: 4%
    3: 2,   # Level 3: 2%
    4: 1,   # Level 4: 1%
}

@api_router.post("/investments")
async def create_investment(investment: InvestmentCreate, user: dict = Depends(get_current_user)):
    # Verify KYC
    if user.get("kyc_status") != "approved":
        raise HTTPException(status_code=403, detail="KYC verification required")
    
    # Get plan
    plan = await db.investment_plans.find_one({"id": investment.plan_id, "active": True}, {"_id": 0})
    if not plan:
        raise HTTPException(status_code=404, detail="Investment plan not found")
    
    # Validate amount
    if investment.amount < plan["min_amount"] or investment.amount > plan["max_amount"]:
        raise HTTPException(status_code=400, detail=f"Amount must be between {plan['min_amount']} and {plan['max_amount']}")
    
    # Check balance
    balance_field = f"balance_{investment.currency.lower()}"
    if user.get(balance_field, 0) < investment.amount:
        raise HTTPException(status_code=400, detail="Insufficient balance")
    
    # Create investment
    investment_id = str(uuid.uuid4())
    expected_return = investment.amount * (plan["roi_percentage"] / 100)
    
    inv_data = {
        "id": investment_id,
        "user_id": user["id"],
        "plan_id": plan["id"],
        "plan_name": plan["name"],
        "amount": investment.amount,
        "currency": investment.currency,
        "roi_percentage": plan["roi_percentage"],
        "expected_return": expected_return,
        "total_earned": 0,
        "duration_days": plan["duration_days"],
        "return_frequency": plan["return_frequency"],
        "capital_back": plan["capital_back"],
        "status": "active",
        "start_date": datetime.now(timezone.utc).isoformat(),
        "end_date": None,
        "last_payout": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.investments.insert_one(inv_data)
    
    # Deduct balance
    await db.users.update_one(
        {"id": user["id"]},
        {
            "$inc": {balance_field: -investment.amount, "total_invested": investment.amount}
        }
    )
    
    # Pay 4-level referral bonuses (percentage of investment)
    if user.get("referred_by"):
        current_referrer_id = user["referred_by"]
        level = 1
        
        while current_referrer_id and level <= 4:
            referrer = await db.users.find_one({"id": current_referrer_id})
            if not referrer:
                break
            
            bonus_percentage = REFERRAL_BONUS_PERCENTAGES.get(level, 0)
            bonus_amount = investment.amount * (bonus_percentage / 100)
            
            if bonus_amount > 0:
                # Add bonus to referrer's balance
                await db.users.update_one(
                    {"id": referrer["id"]},
                    {"$inc": {"referral_earnings": bonus_amount, "balance_zar": bonus_amount}}
                )
                
                # Record referral bonus
                await db.referral_bonuses.insert_one({
                    "id": str(uuid.uuid4()),
                    "referrer_id": referrer["id"],
                    "referred_user_id": user["id"],
                    "investment_id": investment_id,
                    "level": level,
                    "bonus_percentage": bonus_percentage,
                    "investment_amount": investment.amount,
                    "bonus_amount": bonus_amount,
                    "currency": "ZAR",
                    "created_at": datetime.now(timezone.utc).isoformat()
                })
            
            # Move up the chain
            current_referrer_id = referrer.get("referred_by")
            level += 1
    
    if "_id" in inv_data:
        del inv_data["_id"]
    return inv_data

@api_router.get("/investments")
async def get_user_investments(user: dict = Depends(get_current_user)):
    investments = await db.investments.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return investments

@api_router.get("/investments/{investment_id}")
async def get_investment(investment_id: str, user: dict = Depends(get_current_user)):
    investment = await db.investments.find_one({"id": investment_id, "user_id": user["id"]}, {"_id": 0})
    if not investment:
        raise HTTPException(status_code=404, detail="Investment not found")
    return investment

# =============== DEPOSIT ROUTES ===============

PAYMENT_DETAILS = {
    "bank_transfer": {
        "bank_name": "First National Bank",
        "account_name": "Golden Ladies Jewellery (Pty) Ltd",
        "account_number": "62890547123",
        "branch_code": "250655",
        "reference": "GL-{user_id}"
    },
    "crypto_btc": {
        "wallet_address": "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh",
        "network": "Bitcoin"
    },
    "crypto_usdt": {
        "wallet_address": "0x742d35Cc6634C0532925a3b844Bc9e7595f2bD73",
        "network": "TRC20 / ERC20"
    },
    "crypto_eth": {
        "wallet_address": "0x742d35Cc6634C0532925a3b844Bc9e7595f2bD73",
        "network": "Ethereum"
    },
    "mobile_money": {
        "provider": "Various",
        "instructions": "Contact support for mobile money deposit details"
    }
}

MINIMUM_DEPOSIT = {
    "ZAR": 200,  # R200 minimum deposit
    "USDT": 20   # 20 USDT minimum deposit
}

@api_router.get("/deposits/payment-details")
async def get_payment_details(user: dict = Depends(get_current_user)):
    details = {}
    for method, info in PAYMENT_DETAILS.items():
        details[method] = {**info}
        if "reference" in details[method]:
            details[method]["reference"] = details[method]["reference"].format(user_id=user["id"][:8].upper())
    details["minimum_deposit"] = MINIMUM_DEPOSIT
    return details

@api_router.post("/deposits")
async def create_deposit(deposit: DepositCreate, user: dict = Depends(get_current_user)):
    # Check minimum deposit
    min_deposit = MINIMUM_DEPOSIT.get(deposit.currency, 200)
    if deposit.amount < min_deposit:
        raise HTTPException(
            status_code=400, 
            detail=f"Minimum deposit is {deposit.currency == 'ZAR' and 'R' or ''}{min_deposit}{deposit.currency == 'USDT' and ' USDT' or ''}"
        )
    
    deposit_id = str(uuid.uuid4())
    
    deposit_data = {
        "id": deposit_id,
        "user_id": user["id"],
        "amount": deposit.amount,
        "currency": deposit.currency,
        "payment_method": deposit.payment_method,
        "transaction_reference": deposit.transaction_reference,
        "proof_image": deposit.proof_image,
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "processed_at": None,
        "admin_notes": None
    }
    
    await db.deposits.insert_one(deposit_data)
    return {"message": "Deposit submitted for verification", "deposit_id": deposit_id}

@api_router.get("/deposits")
async def get_user_deposits(user: dict = Depends(get_current_user)):
    deposits = await db.deposits.find({"user_id": user["id"]}, {"_id": 0, "proof_image": 0}).sort("created_at", -1).to_list(100)
    return deposits

# =============== WITHDRAWAL ROUTES ===============

WITHDRAWAL_FEE_PERCENTAGE = 5  # 5% withdrawal fee

@api_router.get("/withdrawal-fee")
async def get_withdrawal_fee():
    return {"fee_percentage": WITHDRAWAL_FEE_PERCENTAGE}

@api_router.post("/withdrawals")
async def create_withdrawal(withdrawal: WithdrawalCreate, user: dict = Depends(get_current_user)):
    # Verify KYC
    if user.get("kyc_status") != "approved":
        raise HTTPException(status_code=403, detail="KYC verification required")
    
    # Check balance
    balance_field = f"balance_{withdrawal.currency.lower()}"
    if user.get(balance_field, 0) < withdrawal.amount:
        raise HTTPException(status_code=400, detail="Insufficient balance")
    
    # Minimum withdrawal
    min_withdrawal = 100 if withdrawal.currency == "ZAR" else 10
    if withdrawal.amount < min_withdrawal:
        raise HTTPException(status_code=400, detail=f"Minimum withdrawal is {min_withdrawal} {withdrawal.currency}")
    
    # Calculate 5% withdrawal fee
    fee_amount = withdrawal.amount * (WITHDRAWAL_FEE_PERCENTAGE / 100)
    net_amount = withdrawal.amount - fee_amount
    
    withdrawal_id = str(uuid.uuid4())
    
    withdrawal_data = {
        "id": withdrawal_id,
        "user_id": user["id"],
        "amount": withdrawal.amount,
        "fee_percentage": WITHDRAWAL_FEE_PERCENTAGE,
        "fee_amount": fee_amount,
        "net_amount": net_amount,
        "currency": withdrawal.currency,
        "payment_method": withdrawal.payment_method,
        "wallet_address": withdrawal.wallet_address,
        "bank_name": withdrawal.bank_name,
        "account_number": withdrawal.account_number,
        "account_holder": withdrawal.account_holder,
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "processed_at": None,
        "admin_notes": None
    }
    
    await db.withdrawals.insert_one(withdrawal_data)
    
    # Hold the balance (full amount including fee)
    await db.users.update_one(
        {"id": user["id"]},
        {"$inc": {balance_field: -withdrawal.amount}}
    )
    
    return {
        "message": "Withdrawal request submitted", 
        "withdrawal_id": withdrawal_id,
        "amount": withdrawal.amount,
        "fee_percentage": WITHDRAWAL_FEE_PERCENTAGE,
        "fee_amount": fee_amount,
        "net_amount": net_amount
    }

@api_router.get("/withdrawals")
async def get_user_withdrawals(user: dict = Depends(get_current_user)):
    withdrawals = await db.withdrawals.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return withdrawals

# =============== TRANSACTIONS ROUTES ===============

@api_router.get("/transactions")
async def get_user_transactions(user: dict = Depends(get_current_user), limit: int = 50):
    # Combine deposits, withdrawals, investments
    transactions = []
    
    deposits = await db.deposits.find({"user_id": user["id"]}, {"_id": 0, "proof_image": 0}).to_list(100)
    for d in deposits:
        transactions.append({**d, "type": "deposit"})
    
    withdrawals = await db.withdrawals.find({"user_id": user["id"]}, {"_id": 0}).to_list(100)
    for w in withdrawals:
        transactions.append({**w, "type": "withdrawal"})
    
    investments = await db.investments.find({"user_id": user["id"]}, {"_id": 0}).to_list(100)
    for i in investments:
        transactions.append({**i, "type": "investment"})
    
    # Sort by date
    transactions.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return transactions[:limit]

# =============== REFERRAL ROUTES ===============

@api_router.get("/referrals")
async def get_referral_info(user: dict = Depends(get_current_user)):
    # Get direct referrals (Level 1)
    level1_referrals = await db.users.find({"referred_by": user["id"]}, {"_id": 0, "password": 0}).to_list(100)
    
    # Get Level 2 referrals (referrals of your referrals)
    level1_ids = [r["id"] for r in level1_referrals]
    level2_referrals = await db.users.find({"referred_by": {"$in": level1_ids}}, {"_id": 0, "password": 0}).to_list(500) if level1_ids else []
    
    # Get Level 3 referrals
    level2_ids = [r["id"] for r in level2_referrals]
    level3_referrals = await db.users.find({"referred_by": {"$in": level2_ids}}, {"_id": 0, "password": 0}).to_list(500) if level2_ids else []
    
    # Get Level 4 referrals
    level3_ids = [r["id"] for r in level3_referrals]
    level4_referrals = await db.users.find({"referred_by": {"$in": level3_ids}}, {"_id": 0, "password": 0}).to_list(500) if level3_ids else []
    
    # Get bonus history
    bonus_history = await db.referral_bonuses.find({"referrer_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    return {
        "referral_code": user.get("referral_code"),
        "referral_link": f"https://goldenladies.com/register?ref={user.get('referral_code')}",
        "total_referrals": len(level1_referrals),
        "referral_earnings": user.get("referral_earnings", 0),
        "level_stats": {
            "level_1": {"count": len(level1_referrals), "bonus_per_referral": 50},
            "level_2": {"count": len(level2_referrals), "bonus_per_referral": 25},
            "level_3": {"count": len(level3_referrals), "bonus_per_referral": 15},
            "level_4": {"count": len(level4_referrals), "bonus_per_referral": 10},
        },
        "total_network": len(level1_referrals) + len(level2_referrals) + len(level3_referrals) + len(level4_referrals),
        "referrals": [{"id": r["id"], "name": r["full_name"], "joined": r["created_at"], "level": 1} for r in level1_referrals],
        "bonus_history": bonus_history
    }

# =============== GOLD SHOP ROUTES ===============

@api_router.get("/products")
async def get_products(category: Optional[str] = None, featured: Optional[bool] = None):
    query = {}
    if category:
        query["category"] = category
    if featured is not None:
        query["featured"] = featured
    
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
    return {k: v for k, v in product_data.items() if k != "_id"}

# =============== ADMIN ROUTES ===============

@api_router.get("/admin/stats")
async def get_admin_stats(admin: dict = Depends(get_admin_user)):
    total_users = await db.users.count_documents({"is_admin": False})
    pending_kyc = await db.users.count_documents({"kyc_status": "submitted"})
    pending_deposits = await db.deposits.count_documents({"status": "pending"})
    pending_withdrawals = await db.withdrawals.count_documents({"status": "pending"})
    total_investments = await db.investments.count_documents({})
    
    # Calculate totals
    deposits = await db.deposits.find({"status": "approved"}, {"amount": 1, "currency": 1}).to_list(10000)
    total_deposits_zar = sum(d["amount"] for d in deposits if d.get("currency") == "ZAR")
    total_deposits_usdt = sum(d["amount"] for d in deposits if d.get("currency") == "USDT")
    
    return {
        "total_users": total_users,
        "pending_kyc": pending_kyc,
        "pending_deposits": pending_deposits,
        "pending_withdrawals": pending_withdrawals,
        "total_investments": total_investments,
        "total_deposits_zar": total_deposits_zar,
        "total_deposits_usdt": total_deposits_usdt
    }

@api_router.get("/admin/users")
async def get_all_users(admin: dict = Depends(get_admin_user), skip: int = 0, limit: int = 50):
    users = await db.users.find({"is_admin": False}, {"_id": 0, "password": 0}).skip(skip).limit(limit).to_list(limit)
    total = await db.users.count_documents({"is_admin": False})
    return {"users": users, "total": total}

@api_router.get("/admin/users/{user_id}")
async def get_user_details(user_id: str, admin: dict = Depends(get_admin_user)):
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@api_router.put("/admin/users/{user_id}/toggle-status")
async def toggle_user_status(user_id: str, admin: dict = Depends(get_admin_user)):
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    new_status = not user.get("is_active", True)
    await db.users.update_one({"id": user_id}, {"$set": {"is_active": new_status}})
    return {"message": f"User {'activated' if new_status else 'suspended'}", "is_active": new_status}

@api_router.put("/admin/users/{user_id}/add-balance")
async def add_user_balance(user_id: str, amount: float, currency: str = "ZAR", admin: dict = Depends(get_admin_user)):
    balance_field = f"balance_{currency.lower()}"
    result = await db.users.update_one({"id": user_id}, {"$inc": {balance_field: amount}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": f"Added {amount} {currency} to user balance"}

@api_router.get("/admin/kyc")
async def get_kyc_submissions(status: Optional[str] = None, admin: dict = Depends(get_admin_user)):
    query = {}
    if status:
        query["status"] = status
    submissions = await db.kyc_submissions.find(query, {"_id": 0}).sort("submitted_at", -1).to_list(100)
    
    # Add user info
    for sub in submissions:
        user = await db.users.find_one({"id": sub["user_id"]}, {"_id": 0, "full_name": 1, "email": 1})
        sub["user"] = user
    
    return submissions

@api_router.put("/admin/kyc/{kyc_id}")
async def review_kyc(kyc_id: str, status: str, notes: Optional[str] = None, admin: dict = Depends(get_admin_user)):
    if status not in ["approved", "rejected"]:
        raise HTTPException(status_code=400, detail="Status must be 'approved' or 'rejected'")
    
    kyc = await db.kyc_submissions.find_one({"id": kyc_id})
    if not kyc:
        raise HTTPException(status_code=404, detail="KYC submission not found")
    
    await db.kyc_submissions.update_one(
        {"id": kyc_id},
        {"$set": {"status": status, "reviewer_notes": notes, "reviewed_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Update user KYC status
    user_kyc_status = "approved" if status == "approved" else "rejected"
    await db.users.update_one({"id": kyc["user_id"]}, {"$set": {"kyc_status": user_kyc_status}})
    
    return {"message": f"KYC {status}"}

@api_router.get("/admin/deposits")
async def get_all_deposits(status: Optional[str] = None, admin: dict = Depends(get_admin_user)):
    query = {}
    if status:
        query["status"] = status
    deposits = await db.deposits.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    
    for dep in deposits:
        user = await db.users.find_one({"id": dep["user_id"]}, {"_id": 0, "full_name": 1, "email": 1})
        dep["user"] = user
    
    return deposits

@api_router.put("/admin/deposits/{deposit_id}")
async def process_deposit(deposit_id: str, status: str, notes: Optional[str] = None, admin: dict = Depends(get_admin_user)):
    if status not in ["approved", "rejected"]:
        raise HTTPException(status_code=400, detail="Status must be 'approved' or 'rejected'")
    
    deposit = await db.deposits.find_one({"id": deposit_id})
    if not deposit:
        raise HTTPException(status_code=404, detail="Deposit not found")
    
    if deposit["status"] != "pending":
        raise HTTPException(status_code=400, detail="Deposit already processed")
    
    await db.deposits.update_one(
        {"id": deposit_id},
        {"$set": {"status": status, "admin_notes": notes, "processed_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Add balance if approved
    if status == "approved":
        balance_field = f"balance_{deposit['currency'].lower()}"
        await db.users.update_one({"id": deposit["user_id"]}, {"$inc": {balance_field: deposit["amount"]}})
    
    return {"message": f"Deposit {status}"}

@api_router.get("/admin/withdrawals")
async def get_all_withdrawals(status: Optional[str] = None, admin: dict = Depends(get_admin_user)):
    query = {}
    if status:
        query["status"] = status
    withdrawals = await db.withdrawals.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    
    for w in withdrawals:
        user = await db.users.find_one({"id": w["user_id"]}, {"_id": 0, "full_name": 1, "email": 1})
        w["user"] = user
    
    return withdrawals

@api_router.put("/admin/withdrawals/{withdrawal_id}")
async def process_withdrawal(withdrawal_id: str, status: str, notes: Optional[str] = None, admin: dict = Depends(get_admin_user)):
    if status not in ["approved", "rejected"]:
        raise HTTPException(status_code=400, detail="Status must be 'approved' or 'rejected'")
    
    withdrawal = await db.withdrawals.find_one({"id": withdrawal_id})
    if not withdrawal:
        raise HTTPException(status_code=404, detail="Withdrawal not found")
    
    if withdrawal["status"] != "pending":
        raise HTTPException(status_code=400, detail="Withdrawal already processed")
    
    await db.withdrawals.update_one(
        {"id": withdrawal_id},
        {"$set": {"status": status, "admin_notes": notes, "processed_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Refund balance if rejected
    if status == "rejected":
        balance_field = f"balance_{withdrawal['currency'].lower()}"
        await db.users.update_one({"id": withdrawal["user_id"]}, {"$inc": {balance_field: withdrawal["amount"]}})
    elif status == "approved":
        await db.users.update_one({"id": withdrawal["user_id"]}, {"$inc": {"total_withdrawn": withdrawal["amount"]}})
    
    return {"message": f"Withdrawal {status}"}

# =============== SEED DATA ===============

@api_router.post("/seed")
async def seed_database():
    # Clear old data and reseed
    await db.investment_plans.delete_many({})
    await db.products.delete_many({})
    
    # Investment Plans - Daily Returns
    plans = [
        {"id": str(uuid.uuid4()), "name": "Gold Basic", "min_amount": 200, "max_amount": 500, "roi_percentage": 5, "duration_days": 10, "return_frequency": "daily", "capital_back": True, "currency": "ZAR", "featured": False, "active": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Gold Starter", "min_amount": 200, "max_amount": 500, "roi_percentage": 6.5, "duration_days": 10, "return_frequency": "daily", "capital_back": True, "currency": "ZAR", "featured": False, "active": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Gold Standard", "min_amount": 500, "max_amount": 5000, "roi_percentage": 8, "duration_days": 15, "return_frequency": "daily", "capital_back": True, "currency": "ZAR", "featured": True, "active": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Gold Premium", "min_amount": 5000, "max_amount": 25000, "roi_percentage": 10, "duration_days": 20, "return_frequency": "daily", "capital_back": True, "currency": "ZAR", "featured": True, "active": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Gold Elite", "min_amount": 25000, "max_amount": 100000, "roi_percentage": 12, "duration_days": 30, "return_frequency": "daily", "capital_back": True, "currency": "ZAR", "featured": False, "active": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Crypto Starter", "min_amount": 20, "max_amount": 100, "roi_percentage": 7, "duration_days": 10, "return_frequency": "daily", "capital_back": True, "currency": "USDT", "featured": False, "active": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Crypto Pro", "min_amount": 100, "max_amount": 1000, "roi_percentage": 9, "duration_days": 15, "return_frequency": "daily", "capital_back": True, "currency": "USDT", "featured": True, "active": True, "created_at": datetime.now(timezone.utc).isoformat()},
    ]
    await db.investment_plans.insert_many(plans)
    
    # Gold Jewelry Products (40% discounted prices)
    products = [
        {"id": str(uuid.uuid4()), "name": "22K Gold Ring - Classic", "description": "Beautiful 22K gold ring with classic design. Perfect for everyday elegance.", "price": 5100, "currency": "ZAR", "category": "rings", "image_url": "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=500", "stock": 15, "weight_grams": 5.5, "purity": "22K", "featured": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "24K Gold Necklace", "description": "Stunning 24K pure gold necklace. A statement piece for special occasions.", "price": 27000, "currency": "ZAR", "category": "necklaces", "image_url": "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=500", "stock": 8, "weight_grams": 25, "purity": "24K", "featured": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "18K Gold Earrings", "description": "Elegant 18K gold earrings with diamond accents.", "price": 7200, "currency": "ZAR", "category": "earrings", "image_url": "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=500", "stock": 20, "weight_grams": 8, "purity": "18K", "featured": False, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Gold Bar 10g", "description": "Investment grade 24K gold bar. 10 grams of pure gold.", "price": 9000, "currency": "ZAR", "category": "bars", "image_url": "https://images.unsplash.com/photo-1610375461246-83df859d849d?w=500", "stock": 50, "weight_grams": 10, "purity": "24K", "featured": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "22K Gold Bracelet", "description": "Luxurious 22K gold bracelet with intricate design.", "price": 11100, "currency": "ZAR", "category": "bracelets", "image_url": "https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=500", "stock": 12, "weight_grams": 15, "purity": "22K", "featured": False, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Gold Wedding Band Set", "description": "Matching 22K gold wedding bands for couples.", "price": 13200, "currency": "ZAR", "category": "rings", "image_url": "https://images.unsplash.com/photo-1515377905703-c4788e51af15?w=500", "stock": 10, "weight_grams": 12, "purity": "22K", "featured": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Gold Chain Necklace", "description": "Classic 18K gold chain necklace, 50cm length.", "price": 16800, "currency": "ZAR", "category": "necklaces", "image_url": "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=500", "stock": 15, "weight_grams": 18, "purity": "18K", "featured": False, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Gold Stud Earrings", "description": "Simple and elegant 24K gold stud earrings.", "price": 3900, "currency": "ZAR", "category": "earrings", "image_url": "https://images.unsplash.com/photo-1630019852942-f89202989a59?w=500", "stock": 25, "weight_grams": 4, "purity": "24K", "featured": False, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Gold Bar 50g", "description": "Investment grade 24K gold bar. 50 grams of pure gold.", "price": 43200, "currency": "ZAR", "category": "bars", "image_url": "https://images.unsplash.com/photo-1624365168968-f283d506c6b6?w=500", "stock": 20, "weight_grams": 50, "purity": "24K", "featured": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Gold Bangle", "description": "Traditional 22K gold bangle with ethnic design.", "price": 21000, "currency": "ZAR", "category": "bracelets", "image_url": "https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=500", "stock": 8, "weight_grams": 28, "purity": "22K", "featured": False, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Diamond Gold Ring", "description": "18K gold ring with 0.5 carat diamond.", "price": 33000, "currency": "ZAR", "category": "rings", "image_url": "https://images.unsplash.com/photo-1603561591411-07134e71a2a9?w=500", "stock": 5, "weight_grams": 6, "purity": "18K", "featured": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "name": "Gold Pendant Necklace", "description": "Elegant 22K gold pendant with delicate chain.", "price": 11700, "currency": "ZAR", "category": "necklaces", "image_url": "https://images.unsplash.com/photo-1602173574767-37ac01994b2a?w=500", "stock": 18, "weight_grams": 10, "purity": "22K", "featured": False, "created_at": datetime.now(timezone.utc).isoformat()},
    ]
    await db.products.insert_many(products)
    
    # Create admin user
    admin_exists = await db.users.find_one({"email": "admin@goldenladies.com"})
    if not admin_exists:
        admin_user = {
            "id": str(uuid.uuid4()),
            "email": "admin@goldenladies.com",
            "password": hash_password("admin123"),
            "full_name": "Admin",
            "phone": None,
            "balance_zar": 0,
            "balance_usdt": 0,
            "total_invested": 0,
            "total_earnings": 0,
            "total_withdrawn": 0,
            "referral_code": "GLADMIN",
            "referred_by": None,
            "referral_count": 0,
            "referral_earnings": 0,
            "kyc_status": "approved",
            "is_admin": True,
            "is_active": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(admin_user)
    
    return {"message": "Database seeded successfully"}

@api_router.get("/")
async def root():
    return {"message": "Golden Ladies Jewellery API", "version": "1.0"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
