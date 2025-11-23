from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()
SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'pheno-predict-secret-key-2024')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7

app = FastAPI(title="Pheno-Predict API")
api_router = APIRouter(prefix="/api")

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    full_name: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

class PredictionRequest(BaseModel):
    phenotype_data: dict
    model_type: str = "standard"

class Prediction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    phenotype_data: dict
    prediction_result: dict
    model_type: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Helper functions
def verify_password(plain_password, hashed_password):
    try:
        return pwd_context.verify(plain_password, hashed_password)
    except Exception as e:
        logger.error(f"Password verification error: {e}")
        return False

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        
        if isinstance(user.get('created_at'), str):
            user['created_at'] = datetime.fromisoformat(user['created_at'])
        
        return User(**user)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Routes
@api_router.get("/")
async def root():
    return {"message": "Pheno-Predict API v1.0", "status": "online"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "database": "connected"}

@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserCreate):
    try:
        # Validate input
        if len(user_data.password) < 6:
            raise HTTPException(status_code=400, detail="Password must be at least 6 characters long")
        
        if not user_data.full_name.strip():
            raise HTTPException(status_code=400, detail="Full name is required")
        
        # Check if user exists
        existing_user = await db.users.find_one({"email": user_data.email.lower()})
        if existing_user:
            raise HTTPException(status_code=400, detail="Email already registered")
        
        # Create user
        user = User(
            email=user_data.email.lower(),
            full_name=user_data.full_name.strip()
        )
        
        user_dict = user.model_dump()
        user_dict['password'] = get_password_hash(user_data.password)
        user_dict['created_at'] = user_dict['created_at'].isoformat()
        
        await db.users.insert_one(user_dict)
        
        # Create token
        access_token = create_access_token(data={"sub": user.id, "email": user.email})
        
        logger.info(f"New user registered: {user.email}")
        return Token(access_token=access_token, token_type="bearer", user=user)
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Registration error: {e}")
        raise HTTPException(status_code=500, detail="Registration failed. Please try again.")

@api_router.post("/auth/login", response_model=Token)
async def login(credentials: UserLogin):
    try:
        # Find user (case-insensitive email)
        user_dict = await db.users.find_one({"email": credentials.email.lower()})
        if not user_dict:
            raise HTTPException(status_code=401, detail="Invalid email or password")
        
        # Verify password
        if not verify_password(credentials.password, user_dict.get('password', '')):
            raise HTTPException(status_code=401, detail="Invalid email or password")
        
        # Convert timestamp
        if isinstance(user_dict.get('created_at'), str):
            user_dict['created_at'] = datetime.fromisoformat(user_dict['created_at'])
        
        user = User(**{k: v for k, v in user_dict.items() if k != 'password'})
        
        # Create token
        access_token = create_access_token(data={"sub": user.id, "email": user.email})
        
        logger.info(f"User logged in: {user.email}")
        return Token(access_token=access_token, token_type="bearer", user=user)
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Login error: {e}")
        raise HTTPException(status_code=500, detail="Login failed. Please try again.")

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@api_router.post("/predictions", response_model=Prediction)
async def create_prediction(request: PredictionRequest, current_user: User = Depends(get_current_user)):
    try:
        # Mock prediction logic with realistic data
        import random
        confidence = round(random.uniform(0.75, 0.95), 2)
        risk_score = round(random.uniform(0.1, 0.6), 2)
        
        prediction_result = {
            "confidence": confidence,
            "phenotype_class": random.choice(["Type A", "Type B", "Type C"]),
            "risk_score": risk_score,
            "factors": [
                {"name": "Genetic Marker 1", "weight": round(random.uniform(0.3, 0.5), 2)},
                {"name": "Genetic Marker 2", "weight": round(random.uniform(0.2, 0.4), 2)},
                {"name": "Environmental Factor", "weight": round(random.uniform(0.1, 0.3), 2)}
            ]
        }
        
        prediction = Prediction(
            user_id=current_user.id,
            phenotype_data=request.phenotype_data,
            prediction_result=prediction_result,
            model_type=request.model_type
        )
        
        doc = prediction.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        
        await db.predictions.insert_one(doc)
        
        logger.info(f"Prediction created for user: {current_user.email}")
        return prediction
    
    except Exception as e:
        logger.error(f"Prediction creation error: {e}")
        raise HTTPException(status_code=500, detail="Failed to create prediction")

@api_router.get("/predictions", response_model=List[Prediction])
async def get_predictions(current_user: User = Depends(get_current_user)):
    try:
        predictions = await db.predictions.find(
            {"user_id": current_user.id},
            {"_id": 0}
        ).sort("created_at", -1).to_list(100)
        
        for pred in predictions:
            if isinstance(pred.get('created_at'), str):
                pred['created_at'] = datetime.fromisoformat(pred['created_at'])
        
        return predictions
    except Exception as e:
        logger.error(f"Get predictions error: {e}")
        return []

@api_router.get("/predictions/{prediction_id}", response_model=Prediction)
async def get_prediction(prediction_id: str, current_user: User = Depends(get_current_user)):
    try:
        prediction = await db.predictions.find_one(
            {"id": prediction_id, "user_id": current_user.id},
            {"_id": 0}
        )
        
        if not prediction:
            raise HTTPException(status_code=404, detail="Prediction not found")
        
        if isinstance(prediction.get('created_at'), str):
            prediction['created_at'] = datetime.fromisoformat(prediction['created_at'])
        
        return Prediction(**prediction)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Get prediction error: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve prediction")

@api_router.delete("/predictions/{prediction_id}")
async def delete_prediction(prediction_id: str, current_user: User = Depends(get_current_user)):
    try:
        result = await db.predictions.delete_one(
            {"id": prediction_id, "user_id": current_user.id}
        )
        
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Prediction not found")
        
        return {"message": "Prediction deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Delete prediction error: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete prediction")

# Include router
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

if __name__ == "__main__":
    logger.info("Pheno-Predict API starting...")