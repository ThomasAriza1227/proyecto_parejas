import os
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from bson import ObjectId
from database import coleccion_medicamentos
from models import MedicamentoCreate, MedicamentoUpdate, MedicamentoResponse

app = FastAPI(title="API Droguería Salud Vital - ADSO 3409609")

FRONTEND_URL = os.getenv("FRONTEND_URL", "*")
origins = [FRONTEND_URL] if FRONTEND_URL != "*" else ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=FRONTEND_URL != "*",
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def inicio():
    return {"estado": "ok", "servicio": "API Droguería Salud Vital"}


@app.get("/medicamentos", response_model=list[MedicamentoResponse])
async def listar_medicamentos():
    medicamentos = []
    cursor = coleccion_medicamentos.find({})
    async for doc in cursor:
        medicamentos.append(doc)
    return medicamentos


@app.post(
    "/medicamentos",
    response_model=MedicamentoResponse,
    status_code=status.HTTP_201_CREATED,
)
async def crear_medicamento(medicamento: MedicamentoCreate):
    nuevo_doc = medicamento.model_dump()
    resultado = await coleccion_medicamentos.insert_one(nuevo_doc)
    creado = await coleccion_medicamentos.find_one({"_id": resultado.inserted_id})
    return creado


@app.put("/medicamentos/{id}", response_model=MedicamentoResponse)
async def actualizar_medicamento(id: str, datos: MedicamentoUpdate):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=400, detail="ID de medicamento no válido")

    campos_actualizar = {
        k: v for k, v in datos.model_dump().items() if v is not None
    }
    if not campos_actualizar:
        raise HTTPException(status_code=400, detail="No se enviaron campos para actualizar")

    resultado = await coleccion_medicamentos.update_one(
        {"_id": ObjectId(id)}, {"$set": campos_actualizar}
    )
    if resultado.matched_count == 0:
        raise HTTPException(status_code=404, detail="Medicamento no encontrado")

    actualizado = await coleccion_medicamentos.find_one({"_id": ObjectId(id)})
    return actualizado


@app.delete("/medicamentos/{id}")
async def eliminar_medicamento(id: str):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=400, detail="ID de medicamento no válido")

    resultado = await coleccion_medicamentos.delete_one({"_id": ObjectId(id)})
    if resultado.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Medicamento no encontrado")

    return {"mensaje": "Medicamento eliminado correctamente", "id": id}