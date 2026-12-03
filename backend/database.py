import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
DATABASE_NAME = os.getenv("DATABASE_NAME", "adso_db2")

client = AsyncIOMotorClient(MONGODB_URL)
database = client[DATABASE_NAME]
coleccion_medicamentos = database["medicamentos"]