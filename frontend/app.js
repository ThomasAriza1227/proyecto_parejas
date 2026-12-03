const BASE_URL = "https://proyecto-parejas.onrender.com"; // Verifica que sea tu URL exacta en Render
const API_URL = `${BASE_URL}/medicamentos`;
const API_ALIADO_URL =
  "https://clinica-vet-huellas-nube.onrender.com/pacientes";

// Si el aliado te comparte su enlace de Vercel, pégalo aquí (sin / al final)
const URL_VERCEL_ALIADO = "";

let medicamentosCache = [];
let filtroActual = "todos";

const seccionFormulario = document.getElementById("seccion-formulario");
const seccionCatalogo = document.getElementById("seccion-catalogo");
const gridMedicamentos = document.getElementById("grid-medicamentos");
const formMedicamento = document.getElementById("form-medicamento");
const contadorTotal = document.getElementById("contador-total");
const mensajeEstado = document.getElementById("mensaje-estado");
const tituloVista = document.getElementById("titulo-vista");
const subtituloFiltro = document.getElementById("subtitulo-filtro");
const botonesFiltro = document.querySelectorAll(".nav-btn[data-filter]");
const btnIrRegistro = document.getElementById("btn-ir-registro");
const btnCancelar = document.getElementById("btn-cancelar");
const btnCerrarModal = document.getElementById("btn-cerrar-modal");

const formatoMoneda = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

const IMAGEN_RESPALDO =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="180" viewBox="0 0 300 180">' +
      '<rect width="300" height="180" fill="#e2e8f0"/>' +
      '<text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#475569" font-family="sans-serif" font-size="16">Sin Imagen</text>' +
    "</svg>"
  );

function alternarModoFormulario(mostrar) {
  const controles = seccionFormulario.querySelectorAll("input, button");

  if (mostrar) {
    controles.forEach((el) => (el.disabled = false));
    seccionFormulario.classList.remove("oculto");
    document.body.style.overflow = "hidden";
    document.getElementById("nombre").focus();
  } else {
    formMedicamento.reset();
    controles.forEach((el) => (el.disabled = true));
    seccionFormulario.classList.add("oculto");
    document.body.style.overflow = "";
  }
}

btnIrRegistro.addEventListener("click", () => {
  alternarModoFormulario(true);
});

btnCancelar.addEventListener("click", () => {
  alternarModoFormulario(false);
});

btnCerrarModal.addEventListener("click", () => {
  alternarModoFormulario(false);
});

seccionFormulario.addEventListener("click", (e) => {
  if (e.target === seccionFormulario) {
    alternarModoFormulario(false);
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !seccionFormulario.classList.contains("oculto")) {
    alternarModoFormulario(false);
  }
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
    const data = await respuesta.json();
    medicamentosCache = Array.isArray(data) ? data : [];
    actualizarContador();
    renderizarTarjetas();
  } catch (error) {
    medicamentosCache = [];
    actualizarContador();
    renderizarTarjetas();
    gridMedicamentos.innerHTML = `
      <div class="empty-state">
        No se pudo conectar con el servidor FastAPI en ${API_URL}. Verifica que el backend en Render esté activo.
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
      const imagenMed =
        med.imagen_url && med.imagen_url.startsWith("http")
          ? med.imagen_url
          : IMAGEN_RESPALDO;

      return `
        <article class="card">
          <div>
            <img
              src="${imagenMed}"
              alt="${med.nombre}"
              class="card-img"
              onerror="this.onerror=null; this.src='${IMAGEN_RESPALDO}'"
            />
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
    imagen_url: document.getElementById("imagen-url").value.trim(),
    requiere_formula: document.getElementById("requiere_formula").checked,
  };

  try {
    const respuesta = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nuevoMedicamento),
    });

    if (!respuesta.ok) throw new Error("No se pudo guardar el medicamento");

    alternarModoFormulario(false);
    await obtenerMedicamentos();
  } catch (error) {
    mostrarMensaje(
      "Error al registrar. Revisa la conexión con el backend.",
      true,
    );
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
    await obtenerMedicamentos();
  } catch (error) {
    mostrarMensaje("No se pudo eliminar el medicamento.", true);
  }
}

botonesFiltro.forEach((boton) => {
  boton.addEventListener("click", () => {
    alternarModoFormulario(false);
    botonesFiltro.forEach((b) => b.classList.remove("active"));
    boton.classList.add("active");
    filtroActual = boton.dataset.filter;
    renderizarTarjetas();
  });
});

async function cargarServiciosAliados() {
  const contenedorAliados = document.getElementById("contenedor-aliados");
  const estadoAliados = document.getElementById("estado-aliados");

  if (!contenedorAliados || !estadoAliados) return;

  estadoAliados.style.display = "block";
  estadoAliados.textContent =
    "Consultando catálogo en vivo del servidor aliado...";
  contenedorAliados.innerHTML = "";

  try {
    const respuesta = await fetch(API_ALIADO_URL);

    if (!respuesta.ok) {
      throw new Error(
        `El servidor aliado respondió con estado HTTP ${respuesta.status}`,
      );
    }

    const datosExternos = await respuesta.json();

    if (!Array.isArray(datosExternos) || datosExternos.length === 0) {
      estadoAliados.textContent =
        "El servicio aliado está en línea, pero aún no tiene registros publicados.";
      return;
    }

    estadoAliados.style.display = "none";

    const muestraAliados = datosExternos.slice(0, 4);

    muestraAliados.forEach((item) => {
      const titulo = item.nombre_mascota || item.nombre || "Paciente Aliado";
      const especie = item.especie || "No especificada";
      const motivo =
        item.motivo_consulta || item.descripcion || "Atención veterinaria";

      let imagen = IMAGEN_RESPALDO;

      if (item.imagen_url) {
        if (item.imagen_url.startsWith("http")) {
          imagen = item.imagen_url;
        } else if (URL_VERCEL_ALIADO) {
          imagen = `${URL_VERCEL_ALIADO}/${item.imagen_url.replace(/^\/+/, "")}`;
        }
      }

      const tarjeta = document.createElement("article");
      tarjeta.className = "card tarjeta-aliada";
      tarjeta.innerHTML = `
        <div>
          <span class="etiqueta-origen">Aliado Externo</span>
          <img
            src="${imagen}"
            alt="${titulo}"
            class="card-img"
            onerror="this.onerror=null; this.src='${IMAGEN_RESPALDO}'"
          />
          <div class="card-top">
            <h3 class="card-title">${titulo}</h3>
          </div>
          <p class="card-lab"><strong>Especie:</strong> ${especie}</p>
          <p class="card-lab"><strong>Motivo:</strong> ${motivo}</p>
        </div>
      `;
      contenedorAliados.appendChild(tarjeta);
    });
  } catch (error) {
    console.error("Error de interoperabilidad con API aliada:", error);
    estadoAliados.style.display = "block";
    estadoAliados.innerHTML = `
      No fue posible cargar los servicios aliados en este momento
      (el servidor externo puede estar iniciando).
      <br><small>Detalle técnico: ${error.message}</small>
    `;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  alternarModoFormulario(false);
  obtenerMedicamentos();
  cargarServiciosAliados();

  const btnRecargarAliados = document.getElementById("btn-recargar-aliados");
  if (btnRecargarAliados) {
    btnRecargarAliados.addEventListener("click", cargarServiciosAliados);
  }
});