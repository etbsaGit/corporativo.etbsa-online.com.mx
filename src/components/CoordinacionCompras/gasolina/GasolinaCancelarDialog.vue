<template>
  <q-dialog
    :model-value="modelValue"
    @update:model-value="(val) => emit('update:modelValue', val)"
    persistent
  >
    <q-card style="width: 520px; max-width: 95vw">
      <q-card-section class="row items-center bg-negative text-white q-py-sm">
        <q-avatar
          icon="cancel"
          color="white"
          text-color="negative"
          size="32px"
        />
        <div class="q-ml-sm">
          <div class="text-subtitle1 text-weight-bold">
            Cancelar Solicitud de Gasolina
          </div>
          <div class="text-caption" style="opacity: 0.9">
            Solicitud #{{ row?.id }} — {{ row?.vehicle?.placas || "S/P" }}
            ({{ row?.lts_solicitados ?? 0 }} Lts)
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

      <q-card-section class="q-gutter-y-md">
        <q-banner dense rounded class="bg-red-1 text-negative">
          <template v-slot:avatar>
            <q-icon name="warning" color="negative" size="22px" />
          </template>
          <div class="text-caption">
            ¿Estás seguro de cancelar la solicitud
            <strong>#{{ row?.id }}</strong>? Una vez cancelada pasará a estatus
            <strong>Cancelada</strong> y ya
            <strong>no podrá editarse, autorizarse ni dispersarse</strong>
            (solo quedará como registro histórico).
          </div>
        </q-banner>

        <q-input
          v-model="comentarios"
          type="textarea"
          outlined
          dense
          autogrow
          :rows="2"
          label="Motivo de cancelación (opcional)"
          counter
          maxlength="1000"
        />
      </q-card-section>

      <q-separator />

      <q-card-actions align="right" class="bg-grey-1 q-pa-sm">
        <q-btn
          flat
          label="Volver"
          color="grey-8"
          v-close-popup
          :disable="saving"
        />
        <q-btn
          unelevated
          color="negative"
          icon="cancel"
          label="Confirmar Cancelación"
          class="text-weight-bold q-px-md"
          :loading="saving"
          @click="submitCancelar"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref, watch } from "vue";
import { sendRequest } from "src/boot/functions";

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  row: { type: Object, default: null },
});

const emit = defineEmits(["update:modelValue", "cancelled"]);

const comentarios = ref("");
const saving = ref(false);

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      comentarios.value = "";
    }
  }
);

const submitCancelar = async () => {
  if (!props.row?.id) return;
  saving.value = true;
  try {
    const res = await sendRequest(
      "POST",
      {
        comentarios: String(comentarios.value || "").trim() || null,
      },
      `/api/gasolina/${props.row.id}/cancelar`,
      ""
    );
    if (res) {
      emit("update:modelValue", false);
      emit("cancelled", props.row.id);
    }
  } finally {
    saving.value = false;
  }
};
</script>
