<template>
  <div>
    <!-- Barra superior de búsqueda y acciones -->
    <div class="row q-col-gutter-sm items-center q-mb-md">
      <div class="col-12 col-sm-6 col-md-5">
        <q-input
          v-model="search"
          outlined
          dense
          clearable
          debounce="350"
          label="Buscar sucursal por nombre o siglas"
          @update:model-value="onSearchChange"
        >
          <template v-slot:prepend>
            <q-icon name="search" />
          </template>
        </q-input>
      </div>

      <div class="col-12 col-sm-6 col-md-7 flex justify-end">
        <q-btn
          unelevated
          color="primary"
          icon="add_circle"
          label="Agregar sucursal"
          @click="openCreateSucursal"
        />
      </div>
    </div>

    <!-- Tabla principal de Sucursales (con filas expandibles para Departamentos) -->
    <q-table
      flat
      bordered
      dense
      title="Sucursales y Encargados"
      :rows="sucursales"
      :columns="sucursalColumns"
      row-key="id"
      v-model:expanded="expandedIds"
      :rows-per-page-options="[0]"
      no-data-label="No se encontraron sucursales registradas"
    >
      <template v-slot:header="props">
        <q-tr :props="props">
          <q-th auto-width />
          <q-th v-for="col in props.cols" :key="col.name" :props="props">
            {{ col.label }}
          </q-th>
        </q-tr>
      </template>

      <template v-slot:body="props">
        <!-- Fila principal de Sucursal -->
        <q-tr :props="props">
          <q-td auto-width>
            <q-btn
              size="sm"
              color="primary"
              round
              dense
              flat
              :icon="props.expand ? 'expand_more' : 'chevron_right'"
              :aria-label="
                props.expand
                  ? 'Ocultar departamentos'
                  : 'Ver departamentos'
              "
              @click="props.expand = !props.expand"
            >
              <q-tooltip>
                {{
                  props.expand
                    ? "Ocultar departamentos"
                    : "Ver departamentos"
                }}
              </q-tooltip>
            </q-btn>
          </q-td>

          <q-td key="siglas" :props="props">
            <q-badge
              color="primary"
              class="text-weight-bold q-pa-xs"
              :label="props.row.siglas"
            />
          </q-td>

          <q-td key="nombre" :props="props" class="text-weight-medium">
            {{ props.row.nombre }}
          </q-td>

          <q-td key="encargado" :props="props">
            <div class="row items-center no-wrap q-gutter-xs">
              <q-avatar size="26px" color="grey-3" text-color="grey-7">
                <img
                  v-if="props.row.encargado?.picture"
                  :src="props.row.encargado.picture"
                  :alt="formatEncargado(props.row.encargado)"
                  style="object-fit: cover"
                />
                <q-icon v-else name="person" size="18px" />
              </q-avatar>
              <span>{{ formatEncargado(props.row.encargado) }}</span>
            </div>
          </q-td>

          <q-td key="deptos_count" :props="props">
            <q-badge
              :color="(props.row.deptos_count ?? 0) > 0 ? 'secondary' : 'grey-6'"
              :label="props.row.deptos_count ?? 0"
              class="cursor-pointer"
              @click="props.expand = !props.expand"
            >
              <q-tooltip>Haz clic para ver los departamentos</q-tooltip>
            </q-badge>
          </q-td>

          <q-td key="actions" :props="props">
            <q-btn
              dense
              flat
              color="positive"
              icon="add_business"
              @click="openCreateDepto(props.row)"
            >
              <q-tooltip>Agregar departamento a esta sucursal</q-tooltip>
            </q-btn>

            <q-btn
              dense
              flat
              color="blue"
              icon="edit_square"
              @click="openEditSucursal(props.row)"
            >
              <q-tooltip>Editar sucursal</q-tooltip>
            </q-btn>

            <q-btn
              dense
              flat
              color="red"
              icon="delete"
              :disable="(props.row.deptos_count ?? 0) > 0"
              @click="confirmDeleteSucursal(props.row)"
            >
              <q-tooltip>
                {{
                  (props.row.deptos_count ?? 0) > 0
                    ? "Elimina primero los departamentos asociados"
                    : "Eliminar sucursal"
                }}
              </q-tooltip>
            </q-btn>
          </q-td>
        </q-tr>

        <!-- Fila expandida: Departamentos de la Sucursal -->
        <q-tr v-show="props.expand" :props="props">
          <q-td colspan="100%" class="q-pa-md bg-grey-1">
            <q-card flat bordered>
              <q-card-section
                class="row items-center justify-between q-py-sm bg-grey-2"
              >
                <div class="row items-center q-gutter-sm">
                  <q-icon name="account_tree" color="primary" size="20px" />
                  <span class="text-subtitle2 text-primary text-weight-bold">
                    Departamentos de {{ props.row.nombre }} ({{
                      props.row.siglas
                    }})
                  </span>
                </div>

                <q-btn
                  dense
                  unelevated
                  size="sm"
                  color="primary"
                  icon="add"
                  label="Agregar departamento"
                  @click="openCreateDepto(props.row)"
                />
              </q-card-section>

              <q-separator />

              <q-table
                flat
                dense
                hide-pagination
                :rows="props.row.deptos || []"
                :columns="deptoColumns"
                row-key="id"
                :rows-per-page-options="[0]"
                no-data-label="Esta sucursal aún no tiene departamentos registrados"
              >
                <template v-slot:body-cell-siglas="deptoProps">
                  <q-td :props="deptoProps">
                    <q-badge
                      outline
                      color="primary"
                      class="text-weight-bold"
                      :label="deptoProps.row.siglas"
                    />
                  </q-td>
                </template>

                <template v-slot:body-cell-encargado="deptoProps">
                  <q-td :props="deptoProps">
                    <div class="row items-center no-wrap q-gutter-xs">
                      <q-avatar size="24px" color="grey-3" text-color="grey-7">
                        <img
                          v-if="deptoProps.row.encargado?.picture"
                          :src="deptoProps.row.encargado.picture"
                          :alt="formatEncargado(deptoProps.row.encargado)"
                          style="object-fit: cover"
                        />
                        <q-icon v-else name="person_outline" size="16px" />
                      </q-avatar>
                      <span>{{ formatEncargado(deptoProps.row.encargado) }}</span>
                    </div>
                  </q-td>
                </template>

                <template v-slot:body-cell-actions="deptoProps">
                  <q-td :props="deptoProps">
                    <q-btn
                      dense
                      flat
                      size="sm"
                      color="blue"
                      icon="edit_square"
                      @click="openEditDepto(deptoProps.row, props.row)"
                    >
                      <q-tooltip>Editar departamento</q-tooltip>
                    </q-btn>

                    <q-btn
                      dense
                      flat
                      size="sm"
                      color="red"
                      icon="delete"
                      @click="confirmDeleteDepto(deptoProps.row, props.row)"
                    >
                      <q-tooltip>Eliminar departamento</q-tooltip>
                    </q-btn>
                  </q-td>
                </template>
              </q-table>
            </q-card>
          </q-td>
        </q-tr>
      </template>

      <template v-slot:bottom>
        <q-space />
        <q-pagination
          v-if="lastPage > 1"
          v-model="currentPage"
          color="primary"
          :max="lastPage"
          :max-pages="6"
          direction-links
          boundary-links
          gutter="10px"
          icon-first="skip_previous"
          icon-last="skip_next"
          icon-prev="fast_rewind"
          icon-next="fast_forward"
        />
        <q-space />
      </template>
    </q-table>

    <!-- Modal: Crear / Editar Sucursal -->
    <q-dialog v-model="showSucursalDialog" persistent>
      <q-card style="min-width: 420px; max-width: 92vw">
        <q-item class="text-white bg-primary">
          <q-item-section>
            <q-item-label class="text-h6">
              {{ editingSucursalId ? "Editar sucursal" : "Agregar sucursal" }}
            </q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-btn dense flat round icon="close" color="white" v-close-popup />
          </q-item-section>
        </q-item>

        <q-separator />

        <q-form ref="sucursalFormRef" @submit.prevent="saveSucursal">
          <q-card-section class="q-gutter-md">
            <q-input
              v-model="sucursalForm.nombre"
              outlined
              dense
              autofocus
              label="Nombre de la sucursal *"
              maxlength="255"
              :rules="[
                (val) =>
                  (val && val.trim().length > 0) ||
                  'El nombre de la sucursal es obligatorio',
              ]"
            />

            <q-input
              v-model="sucursalForm.siglas"
              outlined
              dense
              label="Siglas *"
              maxlength="20"
              hint="Se guardarán automáticamente en mayúsculas"
              input-style="text-transform: uppercase"
              :rules="[
                (val) =>
                  (val && val.trim().length > 0) ||
                  'Las siglas son obligatorias',
              ]"
            />

            <q-select
              v-model="sucursalForm.encargado_id"
              outlined
              dense
              use-input
              fill-input
              hide-selected
              input-debounce="150"
              emit-value
              map-options
              option-value="id"
              option-label="nombreCompleto"
              label="Encargado de sucursal *"
              :options="filteredEmpleados"
              @filter="filterEmpleados"
              :rules="[
                (val) => !!val || 'Debe seleccionar un encargado',
              ]"
            >
              <template v-slot:prepend v-if="selectedSucursalEncargado">
                <q-avatar size="26px" color="grey-3" text-color="grey-7">
                  <img
                    v-if="selectedSucursalEncargado.picture"
                    :src="selectedSucursalEncargado.picture"
                    :alt="selectedSucursalEncargado.nombreCompleto"
                    style="object-fit: cover"
                  />
                  <q-icon v-else name="person" size="18px" />
                </q-avatar>
              </template>
              <template v-slot:option="scope">
                <q-item v-bind="scope.itemProps">
                  <q-item-section avatar>
                    <q-avatar size="34px" color="grey-3" text-color="grey-7">
                      <img
                        v-if="scope.opt.picture"
                        :src="scope.opt.picture"
                        :alt="scope.opt.nombreCompleto"
                        style="object-fit: cover"
                      />
                      <q-icon v-else name="person" size="20px" />
                    </q-avatar>
                  </q-item-section>
                  <q-item-section>
                    <q-item-label>{{ scope.opt.nombreCompleto }}</q-item-label>
                    <q-item-label
                      v-if="scope.opt.sucursal || scope.opt.departamento"
                      caption
                    >
                      {{
                        [
                          scope.opt.sucursal?.nombre,
                          scope.opt.departamento?.nombre,
                        ]
                          .filter(Boolean)
                          .join(" • ")
                      }}
                    </q-item-label>
                  </q-item-section>
                </q-item>
              </template>
              <template v-slot:no-option>
                <q-item>
                  <q-item-section class="text-grey">
                    No se encontraron empleados
                  </q-item-section>
                </q-item>
              </template>
            </q-select>
          </q-card-section>

          <q-card-actions align="right" class="q-px-md q-pb-md">
            <q-btn flat label="Cancelar" color="grey-7" v-close-popup />
            <q-btn
              unelevated
              type="submit"
              color="primary"
              :label="editingSucursalId ? 'Guardar cambios' : 'Guardar'"
            />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>

    <!-- Modal: Crear / Editar Departamento -->
    <q-dialog v-model="showDeptoDialog" persistent>
      <q-card style="min-width: 420px; max-width: 92vw">
        <q-item class="text-white bg-primary">
          <q-item-section>
            <q-item-label class="text-h6">
              {{
                editingDeptoId
                  ? "Editar departamento"
                  : "Agregar departamento"
              }}
            </q-item-label>
            <q-item-label
              v-if="selectedSucursalForDepto"
              caption
              class="text-grey-3"
            >
              Sucursal: {{ selectedSucursalForDepto.nombre }} ({{
                selectedSucursalForDepto.siglas
              }})
            </q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-btn dense flat round icon="close" color="white" v-close-popup />
          </q-item-section>
        </q-item>

        <q-separator />

        <q-form ref="deptoFormRef" @submit.prevent="saveDepto">
          <q-card-section class="q-gutter-md">
            <q-input
              v-model="deptoForm.nombre"
              outlined
              dense
              autofocus
              label="Nombre del departamento *"
              maxlength="255"
              :rules="[
                (val) =>
                  (val && val.trim().length > 0) ||
                  'El nombre del departamento es obligatorio',
              ]"
            />

            <q-input
              v-model="deptoForm.siglas"
              outlined
              dense
              label="Siglas *"
              maxlength="20"
              hint="Se guardarán automáticamente en mayúsculas"
              input-style="text-transform: uppercase"
              :rules="[
                (val) =>
                  (val && val.trim().length > 0) ||
                  'Las siglas del departamento son obligatorias',
              ]"
            />

            <q-select
              v-model="deptoForm.encargado_id"
              outlined
              dense
              use-input
              fill-input
              hide-selected
              input-debounce="150"
              emit-value
              map-options
              option-value="id"
              option-label="nombreCompleto"
              label="Encargado de departamento *"
              :options="filteredEmpleados"
              @filter="filterEmpleados"
              :rules="[
                (val) => !!val || 'Debe seleccionar un encargado',
              ]"
            >
              <template v-slot:prepend v-if="selectedDeptoEncargado">
                <q-avatar size="26px" color="grey-3" text-color="grey-7">
                  <img
                    v-if="selectedDeptoEncargado.picture"
                    :src="selectedDeptoEncargado.picture"
                    :alt="selectedDeptoEncargado.nombreCompleto"
                    style="object-fit: cover"
                  />
                  <q-icon v-else name="person" size="18px" />
                </q-avatar>
              </template>
              <template v-slot:option="scope">
                <q-item v-bind="scope.itemProps">
                  <q-item-section avatar>
                    <q-avatar size="34px" color="grey-3" text-color="grey-7">
                      <img
                        v-if="scope.opt.picture"
                        :src="scope.opt.picture"
                        :alt="scope.opt.nombreCompleto"
                        style="object-fit: cover"
                      />
                      <q-icon v-else name="person" size="20px" />
                    </q-avatar>
                  </q-item-section>
                  <q-item-section>
                    <q-item-label>{{ scope.opt.nombreCompleto }}</q-item-label>
                    <q-item-label
                      v-if="scope.opt.sucursal || scope.opt.departamento"
                      caption
                    >
                      {{
                        [
                          scope.opt.sucursal?.nombre,
                          scope.opt.departamento?.nombre,
                        ]
                          .filter(Boolean)
                          .join(" • ")
                      }}
                    </q-item-label>
                  </q-item-section>
                </q-item>
              </template>
              <template v-slot:no-option>
                <q-item>
                  <q-item-section class="text-grey">
                    No se encontraron empleados
                  </q-item-section>
                </q-item>
              </template>
            </q-select>
          </q-card-section>

          <q-card-actions align="right" class="q-px-md q-pb-md">
            <q-btn flat label="Cancelar" color="grey-7" v-close-popup />
            <q-btn
              unelevated
              type="submit"
              color="primary"
              :label="editingDeptoId ? 'Guardar cambios' : 'Guardar'"
            />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from "vue";
import { useQuasar } from "quasar";
import { sendRequest, dataIncomplete } from "src/boot/functions";

const $q = useQuasar();

// Datos principales
const sucursales = ref([]);
const empleados = ref([]);
const filteredEmpleados = ref([]);
const expandedIds = ref([]);

// Búsqueda y paginación
const search = ref("");
const currentPage = ref(1);
const lastPage = ref(1);

// Modal Sucursal
const showSucursalDialog = ref(false);
const sucursalFormRef = ref(null);
const editingSucursalId = ref(null);
const sucursalForm = ref({
  nombre: "",
  siglas: "",
  encargado_id: null,
});

// Modal Departamento
const showDeptoDialog = ref(false);
const deptoFormRef = ref(null);
const editingDeptoId = ref(null);
const selectedSucursalForDepto = ref(null);
const deptoForm = ref({
  sucursal_cargo_id: null,
  nombre: "",
  siglas: "",
  encargado_id: null,
});

const selectedSucursalEncargado = computed(
  () =>
    empleados.value.find((e) => e.id === sucursalForm.value.encargado_id) ||
    null
);

const selectedDeptoEncargado = computed(
  () =>
    empleados.value.find((e) => e.id === deptoForm.value.encargado_id) || null
);

const sucursalColumns = [
  {
    name: "siglas",
    label: "Siglas",
    field: "siglas",
    align: "left",
    sortable: true,
  },
  {
    name: "nombre",
    label: "Sucursal",
    field: "nombre",
    align: "left",
    sortable: true,
  },
  {
    name: "encargado",
    label: "Encargado",
    field: (row) => formatEncargado(row.encargado),
    align: "left",
  },
  {
    name: "deptos_count",
    label: "Departamentos",
    field: "deptos_count",
    align: "center",
  },
  {
    name: "actions",
    label: "Acciones",
    field: "actions",
    align: "center",
  },
];

const deptoColumns = [
  {
    name: "siglas",
    label: "Siglas",
    field: "siglas",
    align: "left",
    sortable: true,
  },
  {
    name: "nombre",
    label: "Departamento",
    field: "nombre",
    align: "left",
    sortable: true,
  },
  {
    name: "encargado",
    label: "Encargado",
    field: (row) => formatEncargado(row.encargado),
    align: "left",
  },
  {
    name: "actions",
    label: "Acciones",
    field: "actions",
    align: "center",
  },
];

const formatEncargado = (encargado) => {
  if (!encargado) return "Sin asignar";
  if (encargado.nombreCompleto) return encargado.nombreCompleto;
  return [
    encargado.nombre,
    encargado.segundo_nombre,
    encargado.apellido_paterno,
    encargado.apellido_materno,
  ]
    .filter(Boolean)
    .join(" ");
};

const getEmpleados = async () => {
  const res = await sendRequest("GET", null, "/api/cargo-a/empleados");
  empleados.value = Array.isArray(res) ? res : [];
  filteredEmpleados.value = empleados.value;
};

const filterEmpleados = (val, update) => {
  update(() => {
    const needle = (val || "").trim().toLowerCase();
    if (!needle) {
      filteredEmpleados.value = empleados.value;
      return;
    }

    filteredEmpleados.value = empleados.value.filter((emp) => {
      const nombre = (emp.nombreCompleto || "").toLowerCase();
      const suc = (emp.sucursal?.nombre || "").toLowerCase();
      const dep = (emp.departamento?.nombre || "").toLowerCase();
      return (
        nombre.includes(needle) || suc.includes(needle) || dep.includes(needle)
      );
    });
  });
};

const getSucursales = async (page = 1) => {
  const params = new URLSearchParams({ page: String(page) });
  if (search.value && search.value.trim()) {
    params.append("search", search.value.trim());
  }

  const res = await sendRequest(
    "GET",
    null,
    `/api/cargo-a/sucursales?${params.toString()}`
  );

  sucursales.value = res?.data || [];
  currentPage.value = res?.current_page || 1;
  lastPage.value = res?.last_page || 1;
};

const onSearchChange = () => {
  if (currentPage.value === 1) {
    getSucursales(1);
  } else {
    currentPage.value = 1;
  }
};

// =========================================================================
// CRUD SUCURSALES
// =========================================================================

const openCreateSucursal = () => {
  editingSucursalId.value = null;
  sucursalForm.value = {
    nombre: "",
    siglas: "",
    encargado_id: null,
  };
  filteredEmpleados.value = empleados.value;
  showSucursalDialog.value = true;
};

const openEditSucursal = (row) => {
  editingSucursalId.value = row.id;
  sucursalForm.value = {
    nombre: row.nombre || "",
    siglas: row.siglas || "",
    encargado_id: row.encargado_id || row.encargado?.id || null,
  };
  filteredEmpleados.value = empleados.value;
  showSucursalDialog.value = true;
};

const saveSucursal = async () => {
  const valid = await sucursalFormRef.value.validate();
  if (!valid) {
    dataIncomplete();
    return;
  }

  const payload = {
    nombre: sucursalForm.value.nombre.trim(),
    siglas: sucursalForm.value.siglas.trim().toUpperCase(),
    encargado_id: sucursalForm.value.encargado_id,
  };

  if (editingSucursalId.value) {
    await sendRequest(
      "PUT",
      payload,
      `/api/cargo-a/sucursales/${editingSucursalId.value}`
    );
  } else {
    await sendRequest("POST", payload, "/api/cargo-a/sucursales");
  }

  showSucursalDialog.value = false;
  await getSucursales(currentPage.value);
};

const confirmDeleteSucursal = (row) => {
  $q.dialog({
    title: "Eliminar sucursal",
    message: `¿Seguro que deseas eliminar la sucursal "${row.nombre}" (${row.siglas})?`,
    cancel: { label: "Cancelar", flat: true, color: "grey-7" },
    ok: { label: "Eliminar", color: "negative", unelevated: true },
    persistent: true,
  }).onOk(async () => {
    await sendRequest("DELETE", null, `/api/cargo-a/sucursales/${row.id}`);
    expandedIds.value = expandedIds.value.filter((id) => id !== row.id);
    const targetPage =
      sucursales.value.length === 1 && currentPage.value > 1
        ? currentPage.value - 1
        : currentPage.value;
    await getSucursales(targetPage);
  });
};

// =========================================================================
// CRUD DEPARTAMENTOS POR SUCURSAL
// =========================================================================

const openCreateDepto = (sucursalRow) => {
  editingDeptoId.value = null;
  selectedSucursalForDepto.value = sucursalRow;
  deptoForm.value = {
    sucursal_cargo_id: sucursalRow.id,
    nombre: "",
    siglas: "",
    encargado_id: null,
  };
  filteredEmpleados.value = empleados.value;
  showDeptoDialog.value = true;
};

const openEditDepto = (deptoRow, sucursalRow) => {
  editingDeptoId.value = deptoRow.id;
  selectedSucursalForDepto.value = sucursalRow;
  deptoForm.value = {
    sucursal_cargo_id: deptoRow.sucursal_cargo_id || sucursalRow.id,
    nombre: deptoRow.nombre || "",
    siglas: deptoRow.siglas || "",
    encargado_id: deptoRow.encargado_id || deptoRow.encargado?.id || null,
  };
  filteredEmpleados.value = empleados.value;
  showDeptoDialog.value = true;
};

const saveDepto = async () => {
  const valid = await deptoFormRef.value.validate();
  if (!valid) {
    dataIncomplete();
    return;
  }

  const payload = {
    sucursal_cargo_id: deptoForm.value.sucursal_cargo_id,
    nombre: deptoForm.value.nombre.trim(),
    siglas: deptoForm.value.siglas.trim().toUpperCase(),
    encargado_id: deptoForm.value.encargado_id,
  };

  if (editingDeptoId.value) {
    await sendRequest(
      "PUT",
      payload,
      `/api/cargo-a/deptos/${editingDeptoId.value}`
    );
  } else {
    await sendRequest("POST", payload, "/api/cargo-a/deptos");
  }

  // Asegurar que la sucursal permanezca expandida para ver el cambio
  if (
    payload.sucursal_cargo_id &&
    !expandedIds.value.includes(payload.sucursal_cargo_id)
  ) {
    expandedIds.value = [...expandedIds.value, payload.sucursal_cargo_id];
  }

  showDeptoDialog.value = false;
  await getSucursales(currentPage.value);
};

const confirmDeleteDepto = (deptoRow, sucursalRow) => {
  $q.dialog({
    title: "Eliminar departamento",
    message: `¿Seguro que deseas eliminar el departamento "${deptoRow.nombre}" (${deptoRow.siglas}) de ${sucursalRow.nombre}?`,
    cancel: { label: "Cancelar", flat: true, color: "grey-7" },
    ok: { label: "Eliminar", color: "negative", unelevated: true },
    persistent: true,
  }).onOk(async () => {
    await sendRequest("DELETE", null, `/api/cargo-a/deptos/${deptoRow.id}`);
    await getSucursales(currentPage.value);
  });
};

watch(currentPage, (newPage) => {
  getSucursales(newPage);
});

onMounted(async () => {
  await Promise.all([getEmpleados(), getSucursales(1)]);
});
</script>
