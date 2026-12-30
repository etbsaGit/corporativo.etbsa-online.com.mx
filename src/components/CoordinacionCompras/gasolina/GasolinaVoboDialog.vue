<template>
  <q-dialog
    :model-value="modelValue"
    @update:model-value="(val) => emit('update:modelValue', val)"
    persistent
  >
    <q-card style="width: 560px; max-width: 95vw">
      <q-card-section class="row items-center bg-teal text-white q-py-sm">
        <q-avatar
          icon="how_to_reg"
          color="white"
          text-color="teal"
          size="32px"
        />
        <div class="q-ml-sm">
          <div class="text-subtitle1 text-weight-bold">
            Confirmación de Enterado (Vo.Bo.)
          </div>
          <div class="text-caption" style="opacity: 0.9">
            Solicitud #{{ row?.id }} —
            {{
              row?.tipo_destino === "bidon"
                ? `Bidón: ${row?.bidon?.bidon || "S/N"}`
                : row?.vehicle?.placas || "S/P"
            }}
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

      <q-form ref="formRef" @submit.prevent="submitVobo">
        <q-card-section class="q-gutter-y-md">
          <!-- Resumen de la solicitud -->
          <div
            class="bg-grey-1 q-pa-sm rounded-borders"
            style="border: 1px solid #e0e0e0"
          >
            <div class="row q-col-gutter-xs text-caption">
              <div class="col-12 col-sm-6">
                <span class="text-grey-7">Solicitante: </span>
                <strong class="text-dark">
                  {{ row?.solicitante?.nombreCompleto || "-" }}
                </strong>
              </div>
              <div class="col-12 col-sm-6">
                <span class="text-grey-7">Litros solicitados: </span>
                <strong class="text-amber-10">
                  {{ row?.lts_solicitados ?? 0 }} L
                </strong>
              </div>
              <div
                v-if="Array.isArray(row?.cargos) && row.cargos.length > 0"
                class="col-12 q-mt-xs"
              >
                <span class="text-grey-7">Cargo(s): </span>
                <span
                  v-for="(c, idx) in row.cargos"
                  :key="c.id || idx"
                  class="q-mr-xs"
                >
                  <q-badge color="blue-grey-2" text-color="blue-grey-10">
                    {{
                      c.sucursal_cargo?.nombre ||
                      c.sucursalCargo?.nombre ||
                      "-"
                    }}
                    <template
                      v-if="c.depto_cargo?.nombre || c.deptoCargo?.nombre"
                    >
                      / {{ c.depto_cargo?.nombre || c.deptoCargo?.nombre }}
                    </template>
                    ({{ formatPorcentaje(c.porcentaje) }}%)
                  </q-badge>
                </span>
              </div>
            </div>
          </div>

          <!-- Aviso informativo -->
          <q-banner dense rounded class="bg-blue-1 text-blue-10">
            <template v-slot:avatar>
              <q-icon name="info" color="primary" size="20px" />
            </template>
            <div class="text-caption">
              Marcar <strong>SÍ</strong> o <strong>NO</strong> únicamente
              registra que estás enterado del cargo y se guarda en la bitácora;
              <strong>no afecta el proceso establecido</strong> de la solicitud.
            </div>
          </q-banner>

          <!-- Selección SÍ / NO -->
          <div>
            <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">
              ¿Estás de acuerdo con este cargo?
              <span class="text-negative">*</span>
            </div>
            <div class="row q-col-gutter-sm">
              <div class="col-6">
                <q-btn
                  class="full-width text-weight-bold"
                  no-caps
                  :unelevated="form.vobo === true"
                  :outline="form.vobo !== true"
                  color="positive"
                  icon="thumb_up"
                  label="SÍ, estoy de acuerdo (Vo.Bo.)"
                  @click="form.vobo = true"
                />
              </div>
              <div class="col-6">
                <q-btn
                  class="full-width text-weight-bold"
                  no-caps
                  :unelevated="form.vobo === false"
                  :outline="form.vobo !== false"
                  color="negative"
                  icon="thumb_down"
                  label="NO estoy de acuerdo"
                  @click="form.vobo = false"
                />
              </div>
            </div>
          </div>

          <!-- Comentarios -->
          <q-input
            v-model="form.comentarios"
            type="textarea"
            outlined
            dense
            autogrow
            :rows="3"
            :label="
              form.vobo === false
                ? 'Comentarios (obligatorio al marcar NO) *'
                : 'Comentarios (opcional)'
            "
            :hint="
              form.vobo === false
                ? 'Indica el motivo por el cual no estás de acuerdo.'
                : 'Puedes dejar este campo vacío si otorgas tu Vo.Bo.'
            "
            :rules="[
              (val) =>
                form.vobo !== false ||
                (Boolean(val) && String(val).trim().length > 0) ||
                'Debe ingresar comentarios cuando marca que no está de acuerdo.',
            ]"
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
            :color="form.vobo === false ? 'negative' : 'teal'"
            icon="check"
            label="Guardar Enterado"
            class="text-weight-bold q-px-md"
            :loading="saving"
            :disable="form.vobo === null"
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
  notificadoRecord: { type: Object, default: null },
});

const emit = defineEmits(["update:modelValue", "saved"]);
const $q = useQuasar();

const formRef = ref(null);
const saving = ref(false);
const form = ref({
  vobo: null,
  comentarios: "",
});

const formatPorcentaje = (val) => {
  const num = Number(val);
  if (isNaN(num)) return 0;
  return Number.isInteger(num) ? num : Number(num.toFixed(2));
};

watch(
  () => [props.modelValue, props.notificadoRecord],
  ([open, targetRecord]) => {
    if (!open) return;
    form.value = {
      vobo:
        targetRecord?.vobo === true
          ? true
          : targetRecord?.vobo === false
          ? false
          : null,
      comentarios: targetRecord?.comentarios || "",
    };
  },
  { immediate: true }
);

const submitVobo = async () => {
  if (!props.row?.id) return;
  if (form.value.vobo === null) {
    $q.notify({
      type: "warning",
      message: "Selecciona SÍ o NO para registrar tu confirmación de enterado.",
      position: "top",
    });
    return;
  }
  if (formRef.value) {
    const valid = await formRef.value.validate();
    if (!valid) return;
  }
  const comentariosTrim = String(form.value.comentarios || "").trim();
  if (form.value.vobo === false && !comentariosTrim) {
    $q.notify({
      type: "warning",
      message: "Debe ingresar comentarios cuando marca que no está de acuerdo.",
      position: "top",
    });
    return;
  }

  saving.value = true;
  try {
    const res = await sendRequest(
      "POST",
      {
        vobo: form.value.vobo,
        comentarios: comentariosTrim || null,
      },
      `/api/gasolina/${props.row.id}/vobo-notificado`,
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
