<template>
  <q-item>
    <q-item-section>
      <div class="row q-col-gutter-sm items-center">
        <div class="col-12 col-sm-6 col-md-4">
          <q-input
            outlined
            dense
            clearable
            label="Buscar (ID Edenred, bidón, etiqueta, responsable...)"
            v-model="filterForm.search"
            @update:model-value="onInputChange"
          >
            <template v-slot:prepend>
              <q-icon name="search" />
            </template>
          </q-input>
        </div>

        <div class="col-12 col-sm-6 col-md-3">
          <q-select
            v-model="filterForm.sucursal_id"
            :options="sucursales"
            label="Sucursal"
            option-value="id"
            option-label="nombre"
            emit-value
            map-options
            clearable
            outlined
            dense
            options-dense
            @update:model-value="getRows(1)"
          />
        </div>

        <div class="col-12 col-sm-6 col-md-3">
          <q-select
            v-model="filterForm.departamento_id"
            :options="departamentos"
            label="Departamento"
            option-value="id"
            option-label="nombre"
            emit-value
            map-options
            clearable
            outlined
            dense
            options-dense
            @update:model-value="getRows(1)"
          />
        </div>

        <div class="col-12 col-sm-6 col-md-2 flex justify-end">
          <q-btn
            unelevated
            label="Agregar"
            color="primary"
            icon="add_circle"
            @click="showAdd = true"
          />
        </div>
      </div>
    </q-item-section>
  </q-item>

  <q-item>
    <q-item-section>
      <q-table
        flat
        bordered
        title="Bidones"
        :rows="rows"
        :columns="columns"
        row-key="id"
        dense
        :loading="loading"
        :rows-per-page-options="[0]"
        no-data-label="No hay bidones registrados"
      >
        <template v-slot:body-cell-actions="props">
          <q-td :props="props">
            <q-btn
              dense
              color="primary"
              flat
              icon="edit"
              @click="openEdit(props.row)"
            >
              <q-tooltip>Editar bidón</q-tooltip>
            </q-btn>
            <q-btn
              dense
              color="negative"
              flat
              icon="delete"
              @click="openDelete(props.row)"
            >
              <q-tooltip>Eliminar bidón</q-tooltip>
            </q-btn>
          </q-td>
        </template>

        <template v-slot:body-cell-edenred_id="props">
          <q-td :props="props">
            <q-badge color="blue-grey-8" class="text-weight-bold q-px-sm q-py-xs">
              {{ props.row.edenred_id }}
            </q-badge>
          </q-td>
        </template>

        <template v-slot:body-cell-bidon="props">
          <q-td :props="props" class="text-weight-medium">
            <q-icon name="oil_barrel" color="amber-9" size="16px" class="q-mr-xs" />
            {{ props.row.bidon }}
          </q-td>
        </template>

        <template v-slot:body-cell-etiqueta="props">
          <q-td :props="props">
            <q-badge color="primary" outline class="text-weight-bold q-px-sm">
              {{ props.row.etiqueta }}
            </q-badge>
          </q-td>
        </template>

        <template v-slot:body-cell-sucursal="props">
          <q-td :props="props">
            {{ props.row.sucursal?.nombre || "-" }}
          </q-td>
        </template>

        <template v-slot:body-cell-departamento="props">
          <q-td :props="props">
            {{ props.row.departamento?.nombre || "-" }}
          </q-td>
        </template>

        <template v-slot:body-cell-responsable="props">
          <q-td :props="props">
            <span v-if="props.row.responsable?.nombreCompleto">
              {{ props.row.responsable.nombreCompleto }}
            </span>
            <span v-else class="text-grey-6 text-italic">Sin asignar</span>
          </q-td>
        </template>

        <template v-slot:bottom>
          <q-space />
          <td>
            <q-pagination
              color="primary"
              v-model="current_page"
              :max="last_page"
              :max-pages="6"
              direction-links
              boundary-links
              gutter="10px"
              icon-first="skip_previous"
              icon-last="skip_next"
              icon-prev="fast_rewind"
              icon-next="fast_forward"
              @update:model-value="getRows"
            />
          </td>
          <q-space />
        </template>
      </q-table>
    </q-item-section>
  </q-item>

  <!-- Modal: Registrar Bidón -->
  <q-dialog
    v-model="showAdd"
    transition-show="scale"
    transition-hide="scale"
    persistent
  >
    <q-card style="width: 680px; max-width: 95vw" class="q-pa-none">
      <q-card-section class="bg-primary text-white q-py-sm">
        <div class="row items-center no-wrap">
          <q-avatar
            icon="add_circle"
            color="white"
            text-color="primary"
            size="md"
            class="q-mr-sm"
          />
          <div class="col">
            <div class="text-h6 leading-tight">Registrar Bidón</div>
            <div class="text-caption text-blue-1">
              Complete los datos de identificación y asignación del bidón
            </div>
          </div>
          <q-btn icon="close" flat round dense v-close-popup />
        </div>
      </q-card-section>

      <q-separator />

      <q-card-section class="q-pa-none scroll" style="max-height: 75vh">
        <bidon-form ref="add" :catalogs="catalogs" />
      </q-card-section>

      <q-separator />

      <q-card-actions align="right" class="q-pa-sm bg-grey-2">
        <q-btn flat label="Cancelar" color="grey-8" v-close-popup />
        <q-btn
          unelevated
          label="Guardar Bidón"
          color="primary"
          icon="save"
          :loading="saving"
          @click="postRow"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- Modal: Editar Bidón -->
  <q-dialog
    v-model="showEdit"
    transition-show="scale"
    transition-hide="scale"
    persistent
  >
    <q-card style="width: 680px; max-width: 95vw" class="q-pa-none">
      <q-card-section class="bg-primary text-white q-py-sm">
        <div class="row items-center no-wrap">
          <q-avatar
            icon="edit_square"
            color="white"
            text-color="primary"
            size="md"
            class="q-mr-sm"
          />
          <div class="col">
            <div class="text-h6 leading-tight">Editar Bidón</div>
            <div class="text-caption text-blue-1" v-if="selectedRow">
              Bidón: <strong>{{ selectedRow.bidon }}</strong> &bull; Etiqueta:
              <strong>{{ selectedRow.etiqueta }}</strong>
            </div>
          </div>
          <q-btn icon="close" flat round dense v-close-popup />
        </div>
      </q-card-section>

      <q-separator />

      <q-card-section class="q-pa-none scroll" style="max-height: 75vh">
        <bidon-form ref="edit" :bidon="selectedRow" :catalogs="catalogs" />
      </q-card-section>

      <q-separator />

      <q-card-actions align="right" class="q-pa-sm bg-grey-2 q-gutter-x-sm">
        <q-btn flat label="Cancelar" color="grey-8" v-close-popup />
        <q-btn
          unelevated
          label="Actualizar"
          color="primary"
          icon="save"
          :loading="saving"
          @click="putRow"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- Modal: Confirmar Eliminación -->
  <q-dialog v-model="showDelete" persistent>
    <q-card style="width: 420px; max-width: 95vw">
      <q-card-section class="bg-negative text-white q-py-sm">
        <div class="row items-center no-wrap">
          <q-avatar
            icon="delete_forever"
            color="white"
            text-color="negative"
            size="md"
            class="q-mr-sm"
          />
          <div class="text-subtitle1 text-weight-bold">Eliminar Bidón</div>
        </div>
      </q-card-section>

      <q-card-section class="q-pa-md">
        <div class="text-body2" v-if="selectedRow">
          ¿Seguro que deseas eliminar el bidón
          <strong>{{ selectedRow.bidon }}</strong> (Etiqueta:
          <strong>{{ selectedRow.etiqueta }}</strong>)?
        </div>
      </q-card-section>

      <q-card-actions align="right" class="q-pa-sm bg-grey-2">
        <q-btn flat label="Cancelar" color="grey-8" v-close-popup />
        <q-btn
          unelevated
          label="Eliminar"
          color="negative"
          icon="delete"
          :loading="saving"
          @click="deleteRow"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import { sendRequest, dataIncomplete } from "src/boot/functions";
import BidonForm from "src/components/CoordinacionCompras/BidonForm.vue";

const rows = ref([]);
const loading = ref(false);
const saving = ref(false);
const selectedRow = ref(null);
const add = ref(null);
const edit = ref(null);

const showAdd = ref(false);
const showEdit = ref(false);
const showDelete = ref(false);

const sucursales = ref([]);
const departamentos = ref([]);
const empleados = ref([]);

const catalogs = computed(() => ({
  sucursales: sucursales.value,
  departamentos: departamentos.value,
  empleados: empleados.value,
}));

const current_page = ref(1);
const last_page = ref(1);

const filterForm = ref({
  search: null,
  sucursal_id: null,
  departamento_id: null,
});

const columns = [
  {
    name: "actions",
    align: "left",
    field: "actions",
    label: "Acciones",
  },
  {
    name: "edenred_id",
    align: "left",
    field: "edenred_id",
    label: "ID Edenred",
  },
  {
    name: "bidon",
    align: "left",
    field: "bidon",
    label: "Bidón",
  },
  {
    name: "etiqueta",
    align: "left",
    field: "etiqueta",
    label: "Etiqueta",
  },
  {
    name: "sucursal",
    align: "left",
    field: "sucursal",
    label: "Sucursal",
  },
  {
    name: "departamento",
    align: "left",
    field: "departamento",
    label: "Departamento",
  },
  {
    name: "responsable",
    align: "left",
    field: "responsable",
    label: "Responsable",
  },
];

let timeout = null;
const onInputChange = () => {
  clearTimeout(timeout);
  timeout = setTimeout(() => {
    getRows(1);
  }, 600);
};

const openEdit = (item) => {
  selectedRow.value = item;
  showEdit.value = true;
};

const openDelete = (item) => {
  selectedRow.value = item;
  showDelete.value = true;
};

const getForms = async () => {
  const res = await sendRequest("GET", null, "/api/bidon/forms", "");
  if (res) {
    sucursales.value = res.sucursales || [];
    departamentos.value = res.departamentos || [];
    empleados.value = res.empleados || [];
  }
};

const getRows = async (page = 1) => {
  loading.value = true;
  try {
    const payload = {
      ...filterForm.value,
      page,
    };
    const res = await sendRequest("POST", payload, "/api/bidones", "");
    if (res) {
      rows.value = res.data || [];
      current_page.value = res.current_page || 1;
      last_page.value = res.last_page || 1;
    }
  } finally {
    loading.value = false;
  }
};

const postRow = async () => {
  const valid = await add.value.validate();
  if (!valid) {
    dataIncomplete();
    return;
  }
  saving.value = true;
  try {
    const res = await sendRequest("POST", add.value.formBidon, "/api/bidon", "");
    if (res) {
      showAdd.value = false;
      getRows(current_page.value);
    }
  } finally {
    saving.value = false;
  }
};

const putRow = async () => {
  const valid = await edit.value.validate();
  if (!valid) {
    dataIncomplete();
    return;
  }
  saving.value = true;
  try {
    const payload = edit.value.formBidon;
    const res = await sendRequest(
      "PUT",
      payload,
      `/api/bidon/${payload.id}`,
      ""
    );
    if (res) {
      showEdit.value = false;
      getRows(current_page.value);
    }
  } finally {
    saving.value = false;
  }
};

const deleteRow = async () => {
  if (!selectedRow.value) return;
  saving.value = true;
  try {
    const res = await sendRequest(
      "DELETE",
      null,
      `/api/bidon/${selectedRow.value.id}`,
      ""
    );
    if (res) {
      selectedRow.value = null;
      showDelete.value = false;
      getRows(current_page.value);
    }
  } finally {
    saving.value = false;
  }
};

onMounted(() => {
  getForms();
  getRows(1);
});
</script>
