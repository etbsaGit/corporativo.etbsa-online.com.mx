<template>
  <q-dialog
    :model-value="modelValue"
    @update:model-value="(val) => emit('update:modelValue', val)"
    persistent
  >
    <q-card style="width: 620px; max-width: 95vw">
      <q-card-section class="row items-center bg-indigo text-white q-py-sm">
        <q-avatar
          icon="published_with_changes"
          color="white"
          text-color="indigo"
          size="32px"
        />
        <div class="q-ml-sm">
          <div class="text-subtitle1 text-weight-bold">
            Solicitar Modificación
          </div>
          <div class="text-caption" style="opacity: 0.9">
            Solicitud #{{ row?.id }} — {{ row?.vehicle?.placas || "S/P" }}
            ({{ estatusNombre || "-" }})
          </div>
        </div>
        <q-space />
        <q-btn
          icon="close"
          flat
          round
          dense
          v-close-popup
          :disable="saving"
        />
      </q-card-section>

      <q-form ref="formRef" @submit.prevent="submitModificacion">
        <q-card-section class="q-gutter-y-md">
          <q-banner dense rounded class="bg-indigo-1 text-indigo-10">
            <template v-slot:avatar>
              <q-icon name="info" color="indigo" size="20px" />
            </template>
            <div class="text-caption">
              Los cambios en <strong>Ruta</strong> y/o
              <strong>Usuario Final</strong> quedarán pendientes hasta ser
              autorizados. Al autorizarse, se aplicarán conservando el historial
              de valores anteriores.
            </div>
          </q-banner>

          <!-- Campo 1: Ruta (Google Maps) -->
          <div
            class="q-pa-sm rounded-borders bg-grey-1"
            style="border: 1px solid #e0e0e0"
          >
            <div class="row items-center justify-between q-mb-xs">
              <div
                class="text-caption text-weight-bold text-grey-9 flex items-center"
              >
                <q-icon
                  name="route"
                  size="16px"
                  color="primary"
                  class="q-mr-xs"
                />
                Ruta (Google Maps)
              </div>
              <q-badge
                v-if="hasPendingCampo('recorrido_url')"
                color="amber-9"
                text-color="white"
                class="text-weight-bold"
              >
                Modificación pendiente
              </q-badge>
            </div>
            <div class="text-caption text-grey-7 q-mb-xs ellipsis">
              Actual:
              <a
                v-if="row?.recorrido_url"
                :href="row.recorrido_url"
                target="_blank"
                class="text-primary"
              >
                {{ row.recorrido_url }}
              </a>
              <span v-else class="text-grey-5">Sin ruta registrada</span>
            </div>
            <q-input
              v-model="form.recorrido_url"
              outlined
              dense
              clearable
              bg-color="white"
              label="Nueva URL de ruta (dejar igual si no cambia)"
              placeholder="https://maps.google.com/..."
              :disable="hasPendingCampo('recorrido_url')"
              :rules="[
                (val) =>
                  !val ||
                  String(val).trim() ===
                    String(row?.recorrido_url || '').trim() ||
                  isValidHttpUrl(val) ||
                  'Ingresa una URL válida (http:// o https://)',
              ]"
            />
          </div>

          <!-- Campo 2: Usuario Final -->
          <div
            class="q-pa-sm rounded-borders bg-grey-1"
            style="border: 1px solid #e0e0e0"
          >
            <div class="row items-center justify-between q-mb-xs">
              <div
                class="text-caption text-weight-bold text-grey-9 flex items-center"
              >
                <q-icon
                  name="person"
                  size="16px"
                  color="indigo"
                  class="q-mr-xs"
                />
                Usuario Final
              </div>
              <q-badge
                v-if="hasPendingCampo('usuario_final_id')"
                color="amber-9"
                text-color="white"
                class="text-weight-bold"
              >
                Modificación pendiente
              </q-badge>
            </div>
            <div class="text-caption text-grey-7 q-mb-xs">
              Actual:
              <strong class="text-dark">
                {{
                  row?.usuario_final?.nombreCompleto ||
                  row?.usuarioFinal?.nombreCompleto ||
                  "Sin asignar"
                }}
              </strong>
            </div>
            <q-select
              v-model="form.usuario_final_id"
              :options="filteredEmpleados"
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
              bg-color="white"
              label="Nuevo usuario final (dejar igual si no cambia)"
              :disable="hasPendingCampo('usuario_final_id')"
            />
          </div>

          <!-- Comentarios / Motivo -->
          <q-input
            v-model="form.comentarios"
            type="textarea"
            outlined
            dense
            autogrow
            :rows="2"
            label="Motivo / Comentarios de la modificación (opcional)"
            counter
            maxlength="1000"
          />
        </q-card-section>

        <q-separator />

        <q-card-actions align="right" class="bg-grey-1 q-pa-sm">
          <q-btn
            flat
            label="Cancelar"
            color="grey-8"
            v-close-popup
            :disable="saving"
          />
          <q-btn
            type="submit"
            unelevated
            color="indigo"
            icon="send"
            label="Enviar a Autorización"
            class="text-weight-bold q-px-md"
            :loading="saving"
          />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref, watch } from "vue";
import { useQuasar } from "quasar";
import { sendRequest } from "src/boot/functions";

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  row: { type: Object, default: null },
  estatusNombre: { type: String, default: "" },
  empleados: { type: Array, default: () => [] },
});

const emit = defineEmits(["update:modelValue", "saved"]);
const $q = useQuasar();

const formRef = ref(null);
const saving = ref(false);
const filteredEmpleados = ref([]);
const form = ref({
  recorrido_url: "",
  usuario_final_id: null,
  comentarios: "",
});

const isValidHttpUrl = (val) => {
  if (!val || typeof val !== "string") return false;
  try {
    const parsed = new URL(val.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

const hasPendingCampo = (campo) => {
  if (!props.row || !Array.isArray(props.row.modificaciones)) return false;
  return props.row.modificaciones.some(
    (m) =>
      m.campo === campo &&
      (m.autorizado === null || m.autorizado === undefined)
  );
};

const filterEmpleadosFn = (val, update) => {
  const base = props.empleados || [];
  if (!val) {
    update(() => {
      filteredEmpleados.value = base;
    });
    return;
  }
  const q = val.toLowerCase();
  update(() => {
    filteredEmpleados.value = base.filter((e) =>
      (e.nombreCompleto || "").toLowerCase().includes(q)
    );
  });
};

watch(
  () => [props.modelValue, props.row],
  ([open, currentRow]) => {
    if (!open || !currentRow) return;
    filteredEmpleados.value = props.empleados || [];
    form.value = {
      recorrido_url: currentRow.recorrido_url || "",
      usuario_final_id: currentRow.usuario_final_id
        ? Number(currentRow.usuario_final_id)
        : null,
      comentarios: "",
    };
  },
  { immediate: true }
);

const submitModificacion = async () => {
  if (!props.row?.id) return;
  if (formRef.value) {
    const valid = await formRef.value.validate();
    if (!valid) return;
  }

  const cambios = [];
  const oldRuta = String(props.row.recorrido_url || "").trim();
  const newRuta = String(form.value.recorrido_url || "").trim();
  if (
    !hasPendingCampo("recorrido_url") &&
    newRuta !== "" &&
    newRuta !== oldRuta
  ) {
    cambios.push({ campo: "recorrido_url", valor_nuevo: newRuta });
  }

  const oldUsr = props.row.usuario_final_id
    ? Number(props.row.usuario_final_id)
    : null;
  const newUsr = form.value.usuario_final_id
    ? Number(form.value.usuario_final_id)
    : null;
  if (
    !hasPendingCampo("usuario_final_id") &&
    newUsr !== null &&
    newUsr !== oldUsr
  ) {
    cambios.push({ campo: "usuario_final_id", valor_nuevo: newUsr });
  }

  if (cambios.length === 0) {
    $q.notify({
      type: "warning",
      message:
        "Debes modificar al menos la Ruta o el Usuario Final con un valor diferente al actual.",
      position: "top",
    });
    return;
  }

  saving.value = true;
  try {
    const res = await sendRequest(
      "POST",
      {
        cambios,
        comentarios: String(form.value.comentarios || "").trim() || null,
      },
      `/api/gasolina/${props.row.id}/modificaciones`,
      ""
    );
    if (res) {
      emit("update:modelValue", false);
      emit("saved", res);
    }
  } finally {
    saving.value = false;
  }
};
</script>
