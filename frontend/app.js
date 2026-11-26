const API_URL = "http://127.0.0.1:8000/medicamentos";

let medicamentosCache = [];
let filtroActual = "todos";

const gridMedicamentos = document.getElementById("grid-medicamentos");
const formMedicamento = document.getElementById("form-medicamento");
const contadorTotal = document.getElementById("contador-total");
const mensajeEstado = document.getElementById("mensaje-estado");
const tituloVista = document.getElementById("titulo-vista");
const subtituloFiltro = document.getElementById("subtitulo-filtro");
const botonesFiltro = document.querySelectorAll(".nav-btn[data-filter]");
const btnIrRegistro = document.getElementById("btn-ir-registro");

const formatoMoneda = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

function mostrarMensaje(texto, esError = false) {
  mensajeEstado.textContent = texto;
  mensajeEstado.style.color = esError ? "#dc2626" : "#15803d";
  setTimeout(() => {
    mensajeEstado.textContent = "";
  }, 3500);
}

async function obtenerMedicamentos() {
  try {
    const respuesta = await fetch(API_URL);
    if (!respuesta.ok) throw new Error("Error al consultar la API");
    medicamentosCache = await respuesta.json();
    actualizarContador();
    renderizarTarjetas();
  } catch (error) {
    gridMedicamentos.innerHTML = `
      <div class="empty-state">
        No se pudo conectar con el servidor FastAPI en ${API_URL}. Verifica que el backend esté activo.
      </div>
    `;
  }
}

function actualizarContador() {
  const total = medicamentosCache.length;
  contadorTotal.textContent = `${total} ${total === 1 ? "Medicamento" : "Medicamentos"}`;
}

function renderizarTarjetas() {
  let filtrados = medicamentosCache;

  if (filtroActual === "venta_libre") {
    filtrados = medicamentosCache.filter((m) => !m.requiere_formula);
    tituloVista.textContent = "Medicamentos de Venta Libre";
    subtituloFiltro.textContent = `Mostrando ${filtrados.length} de ${medicamentosCache.length} registros`;
  } else if (filtroActual === "bajo_formula") {
    filtrados = medicamentosCache.filter((m) => m.requiere_formula);
    tituloVista.textContent = "Medicamentos Bajo Fórmula Médica";
    subtituloFiltro.textContent = `Mostrando ${filtrados.length} de ${medicamentosCache.length} registros`;
  } else {
    tituloVista.textContent = "Catálogo Completo";
    subtituloFiltro.textContent = `Mostrando todos los registros (${medicamentosCache.length})`;
  }

  if (filtrados.length === 0) {
    gridMedicamentos.innerHTML = `
      <div class="empty-state">
        No hay medicamentos registrados en esta categoría.
      </div>
    `;
    return;
  }

  gridMedicamentos.innerHTML = filtrados
    .map((med) => {
      const id = med.id || med._id;
      const esFormula = Boolean(med.requiere_formula);
      const badgeClase = esFormula ? "badge-formula" : "badge-libre";
      const badgeTexto = esFormula ? "Bajo Fórmula" : "Venta Libre";

      return `
        <article class="card">
          <div>
            <div class="card-top">
              <h3 class="card-title">${med.nombre}</h3>
              <span class="badge ${badgeClase}">${badgeTexto}</span>
            </div>
            <p class="card-lab">Laboratorio: ${med.laboratorio}</p>
            <p class="card-price">${formatoMoneda.format(med.precio)}</p>
          </div>
          <div class="card-actions">
            <button
              type="button"
              class="btn-card btn-toggle"
              onclick="cambiarEstado('${id}', ${esFormula})"
            >
              Cambiar Estado
            </button>
            <button
              type="button"
              class="btn-card btn-delete"
              onclick="eliminarMedicamento('${id}')"
            >
              Eliminar
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

formMedicamento.addEventListener("submit", async (e) => {
  e.preventDefault();

  const nuevoMedicamento = {
    nombre: document.getElementById("nombre").value.trim(),
    laboratorio: document.getElementById("laboratorio").value.trim(),
    precio: parseFloat(document.getElementById("precio").value),
    requiere_formula: document.getElementById("requiere_formula").checked,
  };

  try {
    const respuesta = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nuevoMedicamento),
    });

    if (!respuesta.ok) throw new Error("No se pudo guardar el medicamento");

    formMedicamento.reset();
    mostrarMensaje("Medicamento registrado correctamente.");
    await obtenerMedicamentos();
  } catch (error) {
    mostrarMensaje("Error al registrar. Revisa la conexión con el backend.", true);
  }
});

async function cambiarEstado(id, estadoActual) {
  try {
    const respuesta = await fetch(`${API_URL}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requiere_formula: !estadoActual }),
    });

    if (!respuesta.ok) throw new Error("Error al actualizar el estado");
    await obtenerMedicamentos();
  } catch (error) {
    mostrarMensaje("No se pudo cambiar el estado del medicamento.", true);
  }
}

async function eliminarMedicamento(id) {
  const confirmado = confirm("¿Seguro que deseas eliminar este medicamento?");
  if (!confirmado) return;

  try {
    const respuesta = await fetch(`${API_URL}/${id}`, {
      method: "DELETE",
    });

    if (!respuesta.ok) throw new Error("Error al eliminar el registro");
    mostrarMensaje("Medicamento eliminado.");
    await obtenerMedicamentos();
  } catch (error) {
    mostrarMensaje("No se pudo eliminar el medicamento.", true);
  }
}

botonesFiltro.forEach((boton) => {
  boton.addEventListener("click", () => {
    botonesFiltro.forEach((b) => b.classList.remove("active"));
    boton.classList.add("active");
    filtroActual = boton.dataset.filter;
    renderizarTarjetas();
  });
});

btnIrRegistro.addEventListener("click", () => {
  const inputNombre = document.getElementById("nombre");
  inputNombre.scrollIntoView({ behavior: "smooth", block: "center" });
  inputNombre.focus();
});

document.addEventListener("DOMContentLoaded", obtenerMedicamentos);