<template>
  <q-dialog
    :model-value="modelValue"
    @update:model-value="(val) => emit('update:modelValue', val)"
    persistent
  >
    <q-card style="width: 520px; max-width: 95vw">
      <q-card-section
        class="row items-center justify-between text-white q-py-sm"
        :class="
          tipo === 'ruta'
            ? 'bg-primary'
            : tipo === 'ticket'
            ? 'bg-teal'
            : 'bg-amber-10'
        "
      >
        <div class="row items-center q-gutter-x-sm">
          <q-icon
            :name="
              tipo === 'ruta'
                ? 'route'
                : tipo === 'ticket'
                ? 'receipt_long'
                : 'photo_camera'
            "
            size="22px"
          />
          <div>
            <div class="text-subtitle1 text-weight-bold leading-tight">
              {{
                tipo === "ruta"
                  ? "Agregar Ruta (Google Maps)"
                  : tipo === "ticket"
                  ? "Subir Foto del Ticket"
                  : "Subir Evidencia del Odómetro"
              }}
            </div>
            <div class="text-caption text-white-8">
              Solicitud #{{ row?.id }} &bull;
              {{
                row?.tipo_destino === "bidon"
                  ? `Bidón: ${row?.bidon?.bidon || "S/N"}`
                  : row?.vehicle?.placas || "S/P"
              }}
            </div>
          </div>
        </div>
        <q-btn
          icon="close"
          flat
          round
          dense
          v-close-popup
          :disable="saving"
        />
      </q-card-section>

      <q-form ref="formRef" @submit.prevent="submitEvidencia">
        <q-card-section class="q-pa-md q-gutter-y-md">
          <!-- Campo único: URL de Ruta -->
          <template v-if="tipo === 'ruta'">
            <q-input
              v-model="form.recorrido_url"
              type="url"
              label="URL del Recorrido (Google Maps) *"
              placeholder="Ej. https://maps.app.goo.gl/... o https://www.google.com/maps/dir/..."
              outlined
              dense
              clearable
              autofocus
              :rules="[
                (val) =>
                  (val && String(val).trim().length > 0) ||
                  'Ingrese la URL del recorrido',
                (val) =>
                  isValidHttpUrl(val) ||
                  'Ingrese una URL válida que inicie con http:// o https://',
              ]"
            >
              <template v-slot:prepend>
                <q-icon name="route" color="positive" />
              </template>
            </q-input>
          </template>

          <!-- Evidencia de Ticket o Odómetro -->
          <template v-else>
            <q-input
              v-if="
                tipo === 'foto_km' &&
                row &&
                (row.km_evento === null || row.km_evento === undefined)
              "
              v-model.number="form.km_evento"
              type="number"
              min="0"
              label="Kilometraje Actual (KM) (Opcional)"
              hint="Esta solicitud también tiene el KM pendiente; puedes capturarlo aquí si lo deseas"
              suffix="km"
              outlined
              dense
              clearable
            >
              <template v-slot:prepend>
                <q-icon name="speed" color="orange-8" />
              </template>
            </q-input>

            <q-file
              v-model="fotoFile"
              :label="
                tipo === 'ticket'
                  ? 'Foto del Ticket de Carga (PNG / JPG) *'
                  : 'Foto del Kilometraje Real (PNG / JPG) *'
              "
              hint="Se comprimirá y convertirá automáticamente a PDF"
              accept=".png,.jpg,.jpeg,image/png,image/jpeg"
              outlined
              dense
              clearable
              :loading="compressingFoto"
              :rules="[
                () =>
                  Boolean(form.foto_km) ||
                  (tipo === 'ticket'
                    ? 'Seleccione la foto del ticket'
                    : 'Seleccione la foto del odómetro'),
              ]"
              @update:model-value="onFotoSelected"
              @rejected="onFotoRejected"
            >
              <template v-slot:prepend>
                <q-icon
                  :name="tipo === 'ticket' ? 'receipt_long' : 'photo_camera'"
                  :color="tipo === 'ticket' ? 'teal' : 'amber-10'"
                />
              </template>
            </q-file>

            <div
              v-if="fotoPreview"
              class="q-pa-xs bg-grey-1 rounded-borders row items-center q-gutter-x-sm"
              style="border: 1px solid #ffb300"
            >
              <q-img
                :src="fotoPreview"
                style="width: 72px; height: 54px"
                fit="cover"
                class="rounded-borders shadow-1"
              />
              <div>
                <div class="text-caption text-weight-bold text-primary">
                  Evidencia lista para subir
                </div>
                <div
                  v-if="fotoSizeKb"
                  class="text-caption text-positive text-weight-medium"
                >
                  PDF comprimido ({{ fotoSizeKb }} KB)
                </div>
              </div>
            </div>
          </template>
        </q-card-section>

        <q-separator />

        <q-card-actions align="right" class="q-pa-sm bg-grey-2">
          <q-btn
            flat
            no-caps
            label="Cancelar"
            color="grey-8"
            v-close-popup
            :disable="saving"
          />
          <q-btn
            unelevated
            no-caps
            type="submit"
            :color="
              tipo === 'ruta'
                ? 'primary'
                : tipo === 'ticket'
                ? 'teal'
                : 'amber-10'
            "
            icon="save"
            label="Guardar"
            :loading="saving"
            :disable="compressingFoto"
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
import { convertImageFileToCompressedPdf } from "src/utils/imageToCompressedPdf";

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  row: { type: Object, default: null },
  tipo: { type: String, default: "ruta" }, // 'ruta' | 'foto_km' | 'ticket'
});

const emit = defineEmits(["update:modelValue", "saved"]);
const $q = useQuasar();

const formRef = ref(null);
const saving = ref(false);
const compressingFoto = ref(false);
const fotoFile = ref(null);
const fotoPreview = ref(null);
const fotoSizeKb = ref(null);
const form = ref({
  recorrido_url: "",
  foto_km: null,
  km_evento: null,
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

watch(
  () => [props.modelValue, props.row, props.tipo],
  ([open]) => {
    if (!open) return;
    fotoFile.value = null;
    fotoPreview.value = null;
    fotoSizeKb.value = null;
    form.value = {
      recorrido_url: props.row?.recorrido_url || "",
      foto_km: null,
      km_evento: null,
    };
  },
  { immediate: true }
);

const onFotoRejected = () => {
  $q.notify({
    type: "negative",
    message: "Solo se permiten imágenes en formato PNG o JPG.",
    position: "top",
  });
};

const onFotoSelected = async (file) => {
  if (!file) {
    form.value.foto_km = null;
    fotoPreview.value = null;
    fotoSizeKb.value = null;
    return;
  }
  const validTypes = ["image/png", "image/jpeg", "image/jpg"];
  const ext = (file.name || "").split(".").pop().toLowerCase();
  if (!validTypes.includes(file.type) && !["png", "jpg", "jpeg"].includes(ext)) {
    onFotoRejected();
    fotoFile.value = null;
    return;
  }
  compressingFoto.value = true;
  try {
    const result = await convertImageFileToCompressedPdf(file);
    form.value.foto_km = result.pdfDataUrl;
    fotoPreview.value = result.previewDataUrl;
    fotoSizeKb.value = Math.max(1, Math.round(result.sizeBytes / 1024));
  } catch (err) {
    console.error("Error comprimiendo foto del odómetro:", err);
    $q.notify({
      type: "negative",
      message: "No se pudo procesar la imagen. Intente con otra foto.",
      position: "top",
    });
    fotoFile.value = null;
    form.value.foto_km = null;
    fotoPreview.value = null;
    fotoSizeKb.value = null;
  } finally {
    compressingFoto.value = false;
  }
};

const submitEvidencia = async () => {
  if (!formRef.value || !props.row?.id) return;
  const valid = await formRef.value.validate();
  if (!valid) return;

  saving.value = true;
  try {
    const payload =
      props.tipo === "ruta"
        ? {
            tipo: "ruta",
            recorrido_url: form.value.recorrido_url.trim(),
          }
        : props.tipo === "ticket"
        ? {
            tipo: "ticket",
            ticket: form.value.foto_km,
          }
        : {
            tipo: "foto_km",
            foto_km: form.value.foto_km,
            ...(form.value.km_evento !== null && form.value.km_evento !== ""
              ? { km_evento: Number(form.value.km_evento) }
              : {}),
          };

    const res = await sendRequest(
      "POST",
      payload,
      `/api/gasolina/${props.row.id}/evidencia`,
      ""
    );
    if (res) {
      emit("update:modelValue", false);
      emit("saved", {
        vehicleId: props.row?.vehicle_id,
        kmEvento: props.tipo === "foto_km" ? form.value.km_evento : null,
      });
    }
  } finally {
    saving.value = false;
  }
};
</script>
