from typing import Optional, Annotated
from pydantic import BaseModel, Field, BeforeValidator

PyObjectId = Annotated[str, BeforeValidator(str)]


class Medicamento(BaseModel):
    nombre: str = Field(..., min_length=2, max_length=100)
    laboratorio: str = Field(..., min_length=2, max_length=100)
    precio: float = Field(..., gt=0)
    requiere_formula: bool = Field(default=False)
    imagen_url: str = Field(..., description="URL pública de la imagen del producto")


class MedicamentoCreate(Medicamento):
    pass


class MedicamentoUpdate(BaseModel):
    nombre: Optional[str] = Field(default=None, min_length=2, max_length=100)
    laboratorio: Optional[str] = Field(default=None, min_length=2, max_length=100)
    precio: Optional[float] = Field(default=None, gt=0)
    requiere_formula: Optional[bool] = None
    imagen_url: Optional[str] = None


class MedicamentoResponse(Medicamento):
    id: Optional[PyObjectId] = Field(alias="_id", default=None)

    model_config = {
        "populate_by_name": True,
        "arbitrary_types_allowed": True,
    }