<template>
  <div class="q-pa-md q-gutter-md report-page">
    <!-- Panel principal de filtros -->
    <q-card flat bordered class="filter-card">
      <q-card-section class="q-pb-sm">
        <div class="row items-center justify-between q-col-gutter-sm">
          <div class="col-12 col-md-auto">
            <div class="row items-center no-wrap q-gutter-sm">
              <q-avatar
                size="38px"
                color="primary"
                text-color="white"
                icon="assessment"
              />
              <div>
                <div class="text-h6 text-weight-bold text-grey-9 lh-tight">
                  Reporte de vacaciones
                </div>
                <div class="text-caption text-grey-6">
                  Combina filtros por sucursal, departamento, empleado y rango
                  de fechas
                </div>
              </div>
            </div>
          </div>

          <div class="col-12 col-md-auto">
            <div class="row items-center q-gutter-xs">
              <span class="text-caption text-grey-6 q-mr-xs">
                Rango rápido:
              </span>
              <q-btn
                v-for="preset in quickRanges"
                :key="preset.key"
                :outline="activePreset !== preset.key"
                :unelevated="activePreset === preset.key"
                rounded
                dense
                size="sm"
                padding="4px 12px"
                :color="activePreset === preset.key ? 'primary' : 'grey-7'"
                :label="preset.label"
                @click="setQuickRange(preset.key)"
              />
            </div>
          </div>
        </div>
      </q-card-section>

      <q-separator />

      <q-card-section class="q-gutter-y-sm">
        <!-- Fila 1: Filtros organizacionales -->
        <div class="row q-col-gutter-md">
          <div class="col-12 col-sm-6 col-md-4">
            <q-select
              v-model="formReport.sucursal_id"
              :options="sucursales"
              label="Sucursal"
              option-value="id"
              option-label="nombre"
              option-disable="inactive"
              emit-value
              map-options
              clearable
              outlined
              dense
              options-dense
              bg-color="white"
              transition-show="jump-up"
              transition-hide="jump-up"
              @update:model-value="onScopeFilterChange"
            >
              <template v-slot:prepend>
                <q-icon name="store" color="grey-6" size="20px" />
              </template>
            </q-select>
          </div>

          <div class="col-12 col-sm-6 col-md-4">
            <q-select
              v-model="formReport.departamento_id"
              :options="departamentos"
              label="Departamento"
              option-value="id"
              option-label="nombre"
              option-disable="inactive"
              emit-value
              map-options
              clearable
              outlined
              dense
              options-dense
              bg-color="white"
              transition-show="jump-up"
              transition-hide="jump-up"
              @update:model-value="onScopeFilterChange"
            >
              <template v-slot:prepend>
                <q-icon name="apartment" color="grey-6" size="20px" />
              </template>
            </q-select>
          </div>

          <div class="col-12 col-sm-12 col-md-4">
            <q-select
              v-model="formReport.empleado_id"
              :options="filteredEmpleados"
              label="Empleado"
              option-value="id"
              :option-label="getEmpleadoLabel"
              option-disable="inactive"
              emit-value
              map-options
              clearable
              outlined
              dense
              options-dense
              use-input
              input-debounce="0"
              behavior="menu"
              bg-color="white"
              transition-show="jump-up"
              transition-hide="jump-up"
              @filter="filterEmpleadosFn"
            >
              <template v-slot:prepend>
                <q-icon name="person_search" color="grey-6" size="20px" />
              </template>
              <template v-slot:no-option>
                <q-item dense>
                  <q-item-section class="text-grey">
                    Sin coincidencias
                  </q-item-section>
                </q-item>
              </template>
            </q-select>
          </div>
        </div>

        <!-- Fila 2: Rango de fechas y botones de acción -->
        <div class="row q-col-gutter-md items-center">
          <div class="col-6 col-sm-6 col-md-3">
            <q-input
              v-model="formReport.start"
              outlined
              dense
              clearable
              readonly
              bg-color="white"
              label="Fecha inicio (Del)"
              @clear="activePreset = null"
            >
              <template v-slot:prepend>
                <q-icon name="event" color="grey-6" size="20px" />
              </template>
              <template v-slot:append>
                <q-icon name="calendar_month" class="cursor-pointer">
                  <q-popup-proxy
                    cover
                    transition-show="scale"
                    transition-hide="scale"
                  >
                    <q-date
                      minimal
                      v-model="formReport.start"
                      mask="YYYY-MM-DD"
                      @update:model-value="activePreset = null"
                    >
                      <div class="row items-center justify-end">
                        <q-btn
                          v-close-popup
                          label="Cerrar"
                          color="primary"
                          flat
                        />
                      </div>
                    </q-date>
                  </q-popup-proxy>
                </q-icon>
              </template>
            </q-input>
          </div>

          <div class="col-6 col-sm-6 col-md-3">
            <q-input
              v-model="formReport.end"
              outlined
              dense
              clearable
              readonly
              bg-color="white"
              label="Fecha fin (Al)"
              @clear="activePreset = null"
            >
              <template v-slot:prepend>
                <q-icon name="event" color="grey-6" size="20px" />
              </template>
              <template v-slot:append>
                <q-icon name="calendar_month" class="cursor-pointer">
                  <q-popup-proxy
                    cover
                    transition-show="scale"
                    transition-hide="scale"
                  >
                    <q-date
                      minimal
                      v-model="formReport.end"
                      mask="YYYY-MM-DD"
                      @update:model-value="activePreset = null"
                    >
                      <div class="row items-center justify-end">
                        <q-btn
                          v-close-popup
                          label="Cerrar"
                          color="primary"
                          flat
                        />
                      </div>
                    </q-date>
                  </q-popup-proxy>
                </q-icon>
              </template>
            </q-input>
          </div>

          <div class="col-12 col-md-6">
            <div class="row items-center justify-end q-gutter-sm">
              <q-btn
                flat
                color="grey-7"
                icon="filter_alt_off"
                label="Limpiar"
                @click="resetFilters"
              />
              <q-btn
                outline
                color="positive"
                icon="table_view"
                label="Excel"
                :loading="exportingExcel"
                @click="exportExcel"
              >
                <q-tooltip>Descargar reporte en formato Excel (.xlsx)</q-tooltip>
              </q-btn>
              <q-btn
                outline
                color="negative"
                icon="picture_as_pdf"
                label="PDF"
                :loading="exportingPdf"
                @click="exportPdf"
              >
                <q-tooltip>Abrir reporte en formato PDF</q-tooltip>
              </q-btn>
              <q-btn
                unelevated
                color="primary"
                icon="search"
                label="Consultar"
                padding="6px 20px"
                :loading="loading"
                @click="getReport"
              />
            </div>
          </div>
        </div>

        <!-- Chips de filtros activos -->
        <div
          v-if="activeFilterChips.length"
          class="row items-center q-gutter-xs q-pt-xs"
        >
          <span class="text-caption text-grey-6 q-mr-xs">
            Filtros activos:
          </span>
          <q-chip
            v-for="chip in activeFilterChips"
            :key="chip.key"
            dense
            removable
            color="primary"
            text-color="white"
            size="sm"
            @remove="clearSingleFilter(chip.key)"
          >
            <strong>{{ chip.label }}:</strong>&nbsp;{{ chip.value }}
          </q-chip>
        </div>
      </q-card-section>
    </q-card>

    <!-- Tarjetas de resumen KPI -->
    <div v-if="hasSearched" class="row q-col-gutter-md">
      <div class="col-12 col-sm-4">
        <q-card flat bordered class="kpi-card kpi-primary">
          <q-card-section class="row items-center no-wrap q-py-md">
            <q-avatar
              color="blue-1"
              text-color="primary"
              icon="groups"
              size="46px"
              class="q-mr-md"
            />
            <div>
              <div class="text-caption text-grey-6 text-uppercase">
                Empleados
              </div>
              <div class="text-h5 text-weight-bold text-grey-9">
                {{ summary.totalEmpleados }}
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-sm-4">
        <q-card flat bordered class="kpi-card kpi-teal">
          <q-card-section class="row items-center no-wrap q-py-md">
            <q-avatar
              color="teal-1"
              text-color="teal-8"
              icon="event_available"
              size="46px"
              class="q-mr-md"
            />
            <div>
              <div class="text-caption text-grey-6 text-uppercase">
                Días tomados
              </div>
              <div class="text-h5 text-weight-bold text-grey-9">
                {{ summary.totalDias }}
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-sm-4">
        <q-card flat bordered class="kpi-card kpi-amber">
          <q-card-section class="row items-center no-wrap q-py-md">
            <q-avatar
              color="amber-1"
              text-color="amber-9"
              icon="date_range"
              size="46px"
              class="q-mr-md"
            />
            <div>
              <div class="text-caption text-grey-6 text-uppercase">
                Periodo consultado
              </div>
              <div class="text-subtitle1 text-weight-bold text-grey-9">
                {{ periodoLabel }}
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <!-- Estado inicial antes de consultar -->
    <q-card
      v-if="!hasSearched && !loading"
      flat
      bordered
      class="text-center q-pa-xl bg-grey-1"
    >
      <q-icon name="manage_search" size="56px" color="grey-5" />
      <div class="text-h6 text-grey-7 q-mt-sm">
        Configura tus filtros y presiona Consultar
      </div>
      <div class="text-body2 text-grey-6 q-mt-xs">
        Puedes dejar campos vacíos para consultar todas las sucursales,
        departamentos o empleados dentro del periodo.
      </div>
    </q-card>

    <!-- Tabla de resultados -->
    <q-table
      v-else
      flat
      bordered
      wrap-cells
      class="report-table"
      title="Reporte de vacaciones"
      :rows="rows"
      :columns="columns"
      :filter="tableFilter"
      :loading="loading"
      :pagination="pagination"
      :rows-per-page-options="[10, 25, 50, 0]"
      row-key="id"
      no-data-label="No se encontraron vacaciones autorizadas para los filtros seleccionados"
      no-results-label="No hay coincidencias con la búsqueda"
    >
      <template v-slot:top-right>
        <q-input
          v-model="tableFilter"
          dense
          outlined
          debounce="200"
          placeholder="Buscar en resultados..."
          clearable
          class="table-search"
        >
          <template v-slot:append>
            <q-icon name="search" />
          </template>
        </q-input>
      </template>

      <template v-slot:body-cell-empleado="props">
        <q-td :props="props">
          <div class="row items-center no-wrap q-gutter-sm">
            <q-avatar size="40px" color="primary" text-color="white">
              <img
                v-if="props.row.picture"
                :src="props.row.picture"
                alt="Foto del empleado"
              />
              <span v-else class="text-subtitle2">
                {{ getInitials(props.row) }}
              </span>
            </q-avatar>
            <span class="text-body1 text-weight-medium text-grey-9">
              {{ getEmpleadoLabel(props.row) }}
            </span>
          </div>
        </q-td>
      </template>

      <template v-slot:body-cell-sucursal="props">
        <q-td :props="props">
          <div class="row items-center no-wrap q-gutter-xs">
            <q-icon name="store" size="16px" color="grey-6" />
            <span>{{ props.row.sucursal?.nombre || "Sin sucursal" }}</span>
          </div>
        </q-td>
      </template>

      <template v-slot:body-cell-departamento="props">
        <q-td :props="props">
          <span>{{
            props.row.departamento?.nombre || "Sin departamento"
          }}</span>
        </q-td>
      </template>

      <template v-slot:body-cell-fecha_de_ingreso="props">
        <q-td :props="props" class="text-center">
          {{ formatDateplusoneSlim(props.row.fecha_de_ingreso) }}
        </q-td>
      </template>

      <template v-slot:body-cell-dias_tomados="props">
        <q-td :props="props" class="text-center">
          <q-badge
            color="primary"
            :label="getDiasTomados(props.row)"
            class="dias-badge text-weight-bold"
          />
        </q-td>
      </template>

      <template v-slot:body-cell-detalle_dias="props">
        <q-td :props="props">
          <div
            v-if="getVacationDaysList(props.row).length"
            class="row items-center q-gutter-xs"
          >
            <q-chip
              v-for="(day, idx) in getVisibleDays(props.row)"
              :key="idx"
              size="md"
              color="blue-1"
              text-color="primary"
              icon="event"
              class="text-weight-medium q-ma-xs"
            >
              {{ formatDateplusoneSlim(day) }}
            </q-chip>
            <q-btn
              v-if="getVacationDaysList(props.row).length > MAX_VISIBLE_DAYS"
              flat
              dense
              rounded
              size="sm"
              color="primary"
              :label="
                expandedRows[props.row.id]
                  ? 'Ver menos'
                  : `+${
                      getVacationDaysList(props.row).length - MAX_VISIBLE_DAYS
                    } más`
              "
              @click="toggleExpandRow(props.row.id)"
            />
          </div>
          <span v-else class="text-grey-6 text-body2">Sin días</span>
        </q-td>
      </template>
    </q-table>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import { api } from "src/boot/axios";
import { sendRequest, show_notify } from "src/boot/functions";
import { formatDateplusoneSlim } from "src/boot/formatFunctions";

const REPORT_OPTIONS_ENDPOINT = "/api/vacationDay/reportOptions";
const REPORT_ENDPOINT = "/api/vacationDay/reportFlexible";
const REPORT_EXCEL_ENDPOINT = "/api/vacationDay/reportFlexible/xlsx";
const REPORT_PDF_ENDPOINT = "/api/vacationDay/reportFlexible/pdf";
const MAX_VISIBLE_DAYS = 6;

const quickRanges = [
  { key: "thisMonth", label: "Este mes" },
  { key: "lastMonth", label: "Mes anterior" },
  { key: "last30", label: "Últimos 30 días" },
  { key: "thisYear", label: "Este año" },
];

const formatISO = (d) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const now = new Date();
const firstDayOfMonth = formatISO(new Date(now.getFullYear(), now.getMonth(), 1));
const today = formatISO(now);

const loading = ref(false);
const exportingExcel = ref(false);
const exportingPdf = ref(false);
const hasSearched = ref(false);
const tableFilter = ref("");
const activePreset = ref("thisMonth");
const expandedRows = ref({});

const rows = ref([]);
const sucursales = ref([]);
const departamentos = ref([]);
const empleados = ref([]);
const filteredEmpleados = ref([]);

const pagination = ref({
  rowsPerPage: 25,
});

const formReport = ref({
  sucursal_id: null,
  departamento_id: null,
  empleado_id: null,
  start: firstDayOfMonth,
  end: today,
});

const getEmpleadoLabel = (emp) => {
  if (!emp) return "";
  return (
    emp.nombreCompleto ||
    emp.apellidoCompleto ||
    [emp.nombre, emp.apellido_paterno, emp.apellido_materno]
      .filter(Boolean)
      .join(" ")
  );
};

const getInitials = (emp) => {
  const first = emp?.nombre?.charAt(0) || "";
  const last = emp?.apellido_paterno?.charAt(0) || "";
  return (first + last).toUpperCase() || "?";
};

const getVacationDaysList = (row) => {
  if (Array.isArray(row?.vacationDetails)) {
    return row.vacationDetails;
  }
  if (Array.isArray(row?.dias)) {
    return row.dias;
  }
  return [];
};

const getVisibleDays = (row) => {
  const days = getVacationDaysList(row);
  if (expandedRows.value[row.id] || days.length <= MAX_VISIBLE_DAYS) {
    return days;
  }
  return days.slice(0, MAX_VISIBLE_DAYS);
};

const toggleExpandRow = (rowId) => {
  expandedRows.value[rowId] = !expandedRows.value[rowId];
};

const getDiasTomados = (row) => {
  if (typeof row?.dias_tomados === "number") {
    return row.dias_tomados;
  }
  if (typeof row?.dias_disfrute === "number") {
    return row.dias_disfrute;
  }
  return getVacationDaysList(row).length;
};

const columns = [
  {
    name: "empleado",
    label: "Empleado",
    align: "left",
    field: (row) => getEmpleadoLabel(row),
    sortable: true,
  },
  {
    name: "sucursal",
    label: "Sucursal",
    align: "left",
    field: (row) => row.sucursal?.nombre || "Sin sucursal",
    sortable: true,
  },
  {
    name: "departamento",
    label: "Departamento",
    align: "left",
    field: (row) => row.departamento?.nombre || "Sin departamento",
    sortable: true,
  },
  {
    name: "fecha_de_ingreso",
    label: "Fecha de ingreso",
    align: "center",
    field: "fecha_de_ingreso",
    sortable: true,
  },
  {
    name: "dias_tomados",
    label: "Días tomados",
    align: "center",
    field: (row) => getDiasTomados(row),
    sortable: true,
  },
  {
    name: "detalle_dias",
    label: "Días en el periodo",
    align: "left",
    field: (row) => getVacationDaysList(row).join(", "),
  },
];

// Empleados acotados por sucursal/departamento si están seleccionados
const scopedEmpleados = computed(() => {
  return empleados.value.filter((emp) => {
    const matchSucursal =
      !formReport.value.sucursal_id ||
      emp.sucursal_id == null ||
      emp.sucursal_id === formReport.value.sucursal_id;
    const matchDepartamento =
      !formReport.value.departamento_id ||
      emp.departamento_id == null ||
      emp.departamento_id === formReport.value.departamento_id;
    return matchSucursal && matchDepartamento;
  });
});

const summary = computed(() => {
  const totalEmpleados = rows.value.length;
  const totalDias = rows.value.reduce(
    (acc, row) => acc + Number(getDiasTomados(row) || 0),
    0
  );
  return { totalEmpleados, totalDias };
});

const periodoLabel = computed(() => {
  if (formReport.value.start && formReport.value.end) {
    return `${formReport.value.start} al ${formReport.value.end}`;
  }
  if (formReport.value.start) {
    return `Desde ${formReport.value.start}`;
  }
  if (formReport.value.end) {
    return `Hasta ${formReport.value.end}`;
  }
  return "Todo el historial";
});

const activeFilterChips = computed(() => {
  const chips = [];
  if (formReport.value.sucursal_id) {
    const suc = sucursales.value.find(
      (s) => s.id === formReport.value.sucursal_id
    );
    if (suc) chips.push({ key: "sucursal_id", label: "Sucursal", value: suc.nombre });
  }
  if (formReport.value.departamento_id) {
    const dep = departamentos.value.find(
      (d) => d.id === formReport.value.departamento_id
    );
    if (dep)
      chips.push({
        key: "departamento_id",
        label: "Departamento",
        value: dep.nombre,
      });
  }
  if (formReport.value.empleado_id) {
    const emp = empleados.value.find(
      (e) => e.id === formReport.value.empleado_id
    );
    if (emp)
      chips.push({
        key: "empleado_id",
        label: "Empleado",
        value: getEmpleadoLabel(emp),
      });
  }
  return chips;
});

const clearSingleFilter = (key) => {
  formReport.value[key] = null;
  if (key === "sucursal_id" || key === "departamento_id") {
    onScopeFilterChange();
  }
};

const onScopeFilterChange = () => {
  filteredEmpleados.value = scopedEmpleados.value;
  if (
    formReport.value.empleado_id &&
    !scopedEmpleados.value.some((e) => e.id === formReport.value.empleado_id)
  ) {
    formReport.value.empleado_id = null;
  }
};

const filterEmpleadosFn = (val, update) => {
  if (!val) {
    update(() => {
      filteredEmpleados.value = scopedEmpleados.value;
    });
    return;
  }

  update(() => {
    const needle = val.toLowerCase();
    filteredEmpleados.value = scopedEmpleados.value.filter((emp) =>
      getEmpleadoLabel(emp).toLowerCase().includes(needle)
    );
  });
};

const setQuickRange = (preset) => {
  const current = new Date();
  activePreset.value = preset;

  if (preset === "thisMonth") {
    formReport.value.start = formatISO(
      new Date(current.getFullYear(), current.getMonth(), 1)
    );
    formReport.value.end = formatISO(
      new Date(current.getFullYear(), current.getMonth() + 1, 0)
    );
  } else if (preset === "lastMonth") {
    formReport.value.start = formatISO(
      new Date(current.getFullYear(), current.getMonth() - 1, 1)
    );
    formReport.value.end = formatISO(
      new Date(current.getFullYear(), current.getMonth(), 0)
    );
  } else if (preset === "last30") {
    const past = new Date(current);
    past.setDate(past.getDate() - 30);
    formReport.value.start = formatISO(past);
    formReport.value.end = formatISO(current);
  } else if (preset === "thisYear") {
    formReport.value.start = formatISO(new Date(current.getFullYear(), 0, 1));
    formReport.value.end = formatISO(new Date(current.getFullYear(), 11, 31));
  }
};

const resetFilters = () => {
  formReport.value = {
    sucursal_id: null,
    departamento_id: null,
    empleado_id: null,
    start: firstDayOfMonth,
    end: today,
  };
  activePreset.value = "thisMonth";
  filteredEmpleados.value = empleados.value;
  tableFilter.value = "";
};

const getForms = async () => {
  const res = await sendRequest("GET", null, REPORT_OPTIONS_ENDPOINT, "");
  sucursales.value = res?.sucursales || [];
  departamentos.value = res?.departamentos || [];
  empleados.value = res?.empleados || [];
  filteredEmpleados.value = empleados.value;
};

const validateDateRange = () => {
  if (
    formReport.value.start &&
    formReport.value.end &&
    formReport.value.start > formReport.value.end
  ) {
    show_notify(
      "La fecha inicial no puede ser mayor a la fecha final",
      "warning",
      "orange"
    );
    return false;
  }
  return true;
};

const buildPayload = () => ({
  sucursal_id: formReport.value.sucursal_id,
  departamento_id: formReport.value.departamento_id,
  empleado_id: formReport.value.empleado_id,
  start: formReport.value.start,
  end: formReport.value.end,
});

const handleBlobError = async (err, fallbackMessage) => {
  try {
    if (err?.response?.data instanceof Blob) {
      const text = await err.response.data.text();
      const parsed = JSON.parse(text);
      if (parsed?.message || parsed?.error) {
        show_notify(parsed.message || parsed.error, "warning", "orange");
        return;
      }
    }
  } catch (_) {
    // fallback below
  }
  show_notify(fallbackMessage, "error", "red");
};

const getReport = async () => {
  if (!validateDateRange()) return;

  loading.value = true;
  expandedRows.value = {};
  try {
    const res = await sendRequest("POST", buildPayload(), REPORT_ENDPOINT, "");
    const list = Array.isArray(res) ? res : res?.data || [];
    rows.value = list.map((item, index) => ({
      ...item,
      id: item.id ?? index,
    }));
    hasSearched.value = true;
  } finally {
    loading.value = false;
  }
};

const exportExcel = async () => {
  if (!validateDateRange()) return;

  exportingExcel.value = true;
  try {
    const res = await api.post(REPORT_EXCEL_ENDPOINT, buildPayload(), {
      responseType: "blob",
    });

    const blob = new Blob([res.data], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `reporte_vacaciones_${today}.xlsx`;
    link.click();
    window.URL.revokeObjectURL(url);
  } catch (err) {
    await handleBlobError(err, "Error al generar el reporte en Excel");
  } finally {
    exportingExcel.value = false;
  }
};

const exportPdf = async () => {
  if (!validateDateRange()) return;

  exportingPdf.value = true;
  try {
    const res = await sendRequest(
      "POST",
      buildPayload(),
      REPORT_PDF_ENDPOINT,
      ""
    );

    const base64 = res?.file_base64 || res;
    if (!base64) {
      show_notify("No se recibió contenido del PDF", "warning", "orange");
      return;
    }

    const binaryString = window.atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    const blob = new Blob([bytes], { type: "application/pdf" });
    const url = window.URL.createObjectURL(blob);
    window.open(url, "_blank");
  } catch (_) {
    // sendRequest ya muestra la notificación del backend
  } finally {
    exportingPdf.value = false;
  }
};

onMounted(() => {
  getForms();
});
</script>

<style scoped>
.filter-card {
  border-radius: 10px;
  background-color: #fcfdfd;
}

.lh-tight {
  line-height: 1.2;
}

.kpi-card {
  border-radius: 10px;
  border-left-width: 4px;
}

.kpi-primary {
  border-left-color: var(--q-primary);
}

.kpi-teal {
  border-left-color: #00897b;
}

.kpi-amber {
  border-left-color: #f57c00;
}

.table-search {
  min-width: 240px;
}

.report-table {
  border-radius: 10px;
}

.report-table :deep(thead tr) {
  background-color: #f4f7f9;
}

.report-table :deep(thead th) {
  font-size: 0.95rem;
  font-weight: 700;
  color: #37474f;
  padding: 14px 16px;
}

.report-table :deep(tbody tr:nth-child(even)) {
  background-color: #fafbfc;
}

.report-table :deep(tbody tr:hover) {
  background-color: #eef5fc;
}

.report-table :deep(tbody td) {
  font-size: 0.95rem;
  padding: 14px 16px;
}

.dias-badge {
  font-size: 1.15rem;
  padding: 8px 16px;
  min-width: 48px;
  justify-content: center;
  border-radius: 8px;
}
</style>
