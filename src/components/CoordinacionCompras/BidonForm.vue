<template>
  <q-form ref="myForm" greedy class="q-pa-md">
    <div class="text-subtitle2 text-weight-bold text-primary q-mb-sm flex items-center">
      <q-icon name="oil_barrel" size="20px" class="q-mr-xs text-amber-9" />
      Identificación del Bidón
    </div>

    <q-card flat bordered class="bg-grey-1 q-mb-md">
      <q-card-section class="q-pa-md">
        <div class="row q-col-gutter-md">
          <div class="col-12 col-sm-4">
            <q-input
              v-model="formBidon.edenred_id"
              label="ID Edenred *"
              placeholder="Ej. ED-001"
              maxlength="255"
              outlined
              dense
              bg-color="white"
              :rules="[
                (val) =>
                  (val && String(val).trim().length > 0) ||
                  'El ID Edenred es obligatorio',
              ]"
            >
              <template v-slot:prepend>
                <q-icon name="credit_card" color="primary" />
              </template>
            </q-input>
          </div>

          <div class="col-12 col-sm-4">
            <q-input
              v-model="formBidon.bidon"
              label="Bidón *"
              placeholder="Ej. Bidón #01"
              maxlength="255"
              outlined
              dense
              bg-color="white"
              :rules="[
                (val) =>
                  (val && String(val).trim().length > 0) ||
                  'El nombre o número del bidón es obligatorio',
              ]"
            >
              <template v-slot:prepend>
                <q-icon name="oil_barrel" color="amber-9" />
              </template>
            </q-input>
          </div>

          <div class="col-12 col-sm-4">
            <q-input
              v-model="formBidon.etiqueta"
              label="Etiqueta *"
              placeholder="Ej. ETQ-01"
              maxlength="255"
              outlined
              dense
              bg-color="white"
              :rules="[
                (val) =>
                  (val && String(val).trim().length > 0) ||
                  'La etiqueta es obligatoria',
              ]"
            >
              <template v-slot:prepend>
                <q-icon name="label" color="primary" />
              </template>
            </q-input>
          </div>
        </div>
      </q-card-section>
    </q-card>

    <div class="text-subtitle2 text-weight-bold text-primary q-mb-sm flex items-center">
      <q-icon name="business" size="20px" class="q-mr-xs" />
      Asignación Organizacional
    </div>

    <q-card flat bordered class="bg-grey-1">
      <q-card-section class="q-pa-md">
        <div class="row q-col-gutter-md">
          <div class="col-12 col-sm-6">
            <q-select
              v-model="formBidon.sucursal_id"
              :options="filteredSucursales"
              :loading="loadingForms"
              label="Sucursal *"
              option-value="id"
              option-label="nombre"
              emit-value
              map-options
              use-input
              input-debounce="0"
              @filter="filterSucursalesFn"
              outlined
              dense
              options-dense
              clearable
              bg-color="white"
              :rules="[(val) => !!val || 'Seleccione una sucursal']"
            >
              <template v-slot:prepend>
                <q-icon name="store" color="primary" />
              </template>
              <template v-slot:no-option>
                <q-item>
                  <q-item-section class="text-grey">
                    Sin resultados
                  </q-item-section>
                </q-item>
              </template>
            </q-select>
          </div>

          <div class="col-12 col-sm-6">
            <q-select
              v-model="formBidon.departamento_id"
              :options="filteredDepartamentos"
              :loading="loadingForms"
              label="Departamento *"
              option-value="id"
              option-label="nombre"
              emit-value
              map-options
              use-input
              input-debounce="0"
              @filter="filterDepartamentosFn"
              outlined
              dense
              options-dense
              clearable
              bg-color="white"
              :rules="[(val) => !!val || 'Seleccione un departamento']"
            >
              <template v-slot:prepend>
                <q-icon name="apartment" color="primary" />
              </template>
              <template v-slot:no-option>
                <q-item>
                  <q-item-section class="text-grey">
                    Sin resultados
                  </q-item-section>
                </q-item>
              </template>
            </q-select>
          </div>

          <div class="col-12">
            <q-select
              v-model="formBidon.responsable_id"
              :options="filteredEmpleados"
              :loading="loadingForms"
              label="Responsable (Opcional)"
              option-value="id"
              option-label="nombreCompleto"
              emit-value
              map-options
              use-input
              input-debounce="0"
              @filter="filterEmpleadosFn"
              outlined
              dense
              options-dense
              clearable
              bg-color="white"
            >
              <template v-slot:prepend>
                <q-icon name="person" color="grey-7" />
              </template>
              <template v-slot:no-option>
                <q-item>
                  <q-item-section class="text-grey">
                    No se encontraron empleados
                  </q-item-section>
                </q-item>
              </template>
            </q-select>
          </div>
        </div>
      </q-card-section>
    </q-card>
  </q-form>
</template>

<script setup>
import { ref, watch, onMounted } from "vue";
import { sendRequest } from "src/boot/functions";

const props = defineProps({
  bidon: {
    type: Object,
    default: null,
  },
  catalogs: {
    type: Object,
    default: () => ({}),
  },
});

const myForm = ref(null);
const loadingForms = ref(false);

const sucursales = ref([]);
const filteredSucursales = ref([]);
const departamentos = ref([]);
const filteredDepartamentos = ref([]);
const empleados = ref([]);
const filteredEmpleados = ref([]);

const formBidon = ref({
  id: null,
  edenred_id: "",
  bidon: "",
  etiqueta: "",
  sucursal_id: null,
  departamento_id: null,
  responsable_id: null,
});

const initForm = () => {
  const b = props.bidon;
  if (b && typeof b === "object") {
    formBidon.value = {
      id: b.id,
      edenred_id: b.edenred_id || "",
      bidon: b.bidon || "",
      etiqueta: b.etiqueta || "",
      sucursal_id: b.sucursal_id ? Number(b.sucursal_id) : null,
      departamento_id: b.departamento_id ? Number(b.departamento_id) : null,
      responsable_id: b.responsable_id ? Number(b.responsable_id) : null,
    };
  } else {
    formBidon.value = {
      id: null,
      edenred_id: "",
      bidon: "",
      etiqueta: "",
      sucursal_id: null,
      departamento_id: null,
      responsable_id: null,
    };
  }
};

const applyCatalogs = (cats) => {
  sucursales.value = cats?.sucursales || [];
  filteredSucursales.value = sucursales.value;
  departamentos.value = cats?.departamentos || [];
  filteredDepartamentos.value = departamentos.value;
  empleados.value = cats?.empleados || [];
  filteredEmpleados.value = empleados.value;
};

const getForms = async () => {
  if (
    props.catalogs &&
    (props.catalogs.sucursales?.length || props.catalogs.departamentos?.length)
  ) {
    applyCatalogs(props.catalogs);
    return;
  }
  loadingForms.value = true;
  try {
    const res = await sendRequest("GET", null, "/api/bidon/forms", "");
    if (res) {
      applyCatalogs(res);
    }
  } finally {
    loadingForms.value = false;
  }
};

const filterSucursalesFn = (val, update) => {
  if (val === "") {
    update(() => {
      filteredSucursales.value = sucursales.value;
    });
    return;
  }
  update(() => {
    const q = val.toLowerCase();
    filteredSucursales.value = sucursales.value.filter(
      (s) => s.nombre && s.nombre.toLowerCase().includes(q)
    );
  });
};

const filterDepartamentosFn = (val, update) => {
  if (val === "") {
    update(() => {
      filteredDepartamentos.value = departamentos.value;
    });
    return;
  }
  update(() => {
    const q = val.toLowerCase();
    filteredDepartamentos.value = departamentos.value.filter(
      (d) => d.nombre && d.nombre.toLowerCase().includes(q)
    );
  });
};

const filterEmpleadosFn = (val, update) => {
  if (val === "") {
    update(() => {
      filteredEmpleados.value = empleados.value;
    });
    return;
  }
  update(() => {
    const q = val.toLowerCase();
    filteredEmpleados.value = empleados.value.filter((e) => {
      const nombre = (
        e.nombreCompleto || `${e.nombre || ""} ${e.apellido_paterno || ""}`
      ).toLowerCase();
      return nombre.includes(q);
    });
  });
};

watch(
  () => props.bidon,
  () => {
    initForm();
  },
  { immediate: true }
);

watch(
  () => props.catalogs,
  (cats) => {
    if (cats && (cats.sucursales?.length || cats.departamentos?.length)) {
      applyCatalogs(cats);
    }
  },
  { deep: true }
);

const validate = async () => {
  if (!myForm.value) return false;
  return await myForm.value.validate();
};

const getPayload = () => ({
  id: formBidon.value.id,
  edenred_id: formBidon.value.edenred_id?.trim() || "",
  bidon: formBidon.value.bidon?.trim() || "",
  etiqueta: formBidon.value.etiqueta?.trim() || "",
  sucursal_id: formBidon.value.sucursal_id
    ? Number(formBidon.value.sucursal_id)
    : null,
  departamento_id: formBidon.value.departamento_id
    ? Number(formBidon.value.departamento_id)
    : null,
  responsable_id: formBidon.value.responsable_id
    ? Number(formBidon.value.responsable_id)
    : null,
});

onMounted(() => {
  getForms();
});

defineExpose({
  get formBidon() {
    return getPayload();
  },
  validate,
});
</script>
