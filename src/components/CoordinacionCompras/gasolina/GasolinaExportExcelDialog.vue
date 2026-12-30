<template>
  <q-dialog
    :model-value="modelValue"
    @update:model-value="(val) => emit('update:modelValue', val)"
    persistent
  >
    <q-card style="width: 520px; max-width: 95vw">
      <q-card-section
        class="row items-center justify-between bg-positive text-white q-py-sm"
      >
        <div class="row items-center q-gutter-x-sm">
          <q-icon name="table_view" size="26px" />
          <div>
            <div class="text-subtitle1 text-weight-bold">
              Descargar Reporte de Dispersiones y Rutas
            </div>
            <div class="text-caption text-white-8">
              Exportar a Excel folio, unidad, solicitante, litros, ruta, fecha y estatus
            </div>
          </div>
        </div>
        <q-btn
          icon="close"
          flat
          round
          dense
          v-close-popup
          :disable="exportingExcel"
        />
      </q-card-section>

      <q-card-section class="q-pa-md q-gutter-y-md">
        <div>
          <div class="text-subtitle2 text-weight-bold text-grey-9 q-mb-xs">
            Seleccione el periodo a exportar:
          </div>
          <div
            class="column q-gutter-y-xs bg-grey-1 q-pa-sm rounded-borders border-grey"
          >
            <q-radio
              v-model="exportForm.periodo"
              val="esta_semana"
              color="positive"
              label="Esta semana (Lunes a Domingo actual)"
              class="text-weight-medium"
            />
            <q-radio
              v-model="exportForm.periodo"
              val="semana_anterior"
              color="positive"
              label="Semana anterior (Lunes a Domingo pasado)"
              class="text-weight-medium"
            />
            <q-radio
              v-model="exportForm.periodo"
              val="rango"
              color="positive"
              label="Rango de fechas personalizado"
              class="text-weight-medium"
            />
          </div>
        </div>

        <div
          v-if="exportForm.periodo === 'rango'"
          class="row q-col-gutter-sm q-pt-xs"
        >
          <div class="col-12 col-sm-6">
            <q-input
              v-model="exportForm.fecha_desde"
              type="date"
              label="Fecha Desde *"
              stack-label
              outlined
              dense
              bg-color="white"
            />
          </div>
          <div class="col-12 col-sm-6">
            <q-input
              v-model="exportForm.fecha_hasta"
              type="date"
              label="Fecha Hasta *"
              stack-label
              outlined
              dense
              bg-color="white"
            />
          </div>
        </div>

        <div>
          <div class="text-subtitle2 text-weight-bold text-grey-9 q-mb-xs">
            Tipo de solicitudes a exportar:
          </div>
          <div
            class="column q-gutter-y-xs bg-grey-1 q-pa-sm rounded-borders border-grey"
          >
            <q-radio
              v-model="exportForm.tipo_solicitud"
              val="ambas"
              color="positive"
              label="Ambas (Automáticas y Manuales)"
              class="text-weight-medium"
            />
            <q-radio
              v-model="exportForm.tipo_solicitud"
              val="manuales"
              color="primary"
              label="Solo solicitudes Manuales"
              class="text-weight-medium"
            />
            <q-radio
              v-model="exportForm.tipo_solicitud"
              val="automaticas"
              color="deep-purple"
              label="Solo solicitudes Automáticas"
              class="text-weight-medium"
            />
          </div>
        </div>

        <div>
          <div class="row items-center justify-between q-mb-xs">
            <div class="text-subtitle2 text-weight-bold text-grey-9">
              Estatus a incluir en el reporte: *
            </div>
            <div class="row items-center q-gutter-x-xs">
              <q-btn
                flat
                dense
                no-caps
                size="sm"
                color="primary"
                label="Seleccionar todos"
                @click="selectAllExportEstatus"
              />
              <q-btn
                flat
                dense
                no-caps
                size="sm"
                color="grey-7"
                label="Limpiar"
                @click="exportForm.estatus_ids = []"
              />
            </div>
          </div>
          <div
            class="row q-col-gutter-xs bg-grey-1 q-pa-sm rounded-borders border-grey"
          >
            <div v-for="opt in estatusOptions" :key="opt.id" class="col-6">
              <q-checkbox
                v-model="exportForm.estatus_ids"
                :val="opt.id"
                :color="opt.color"
                :label="opt.label"
                dense
                class="text-weight-medium"
              />
            </div>
          </div>
          <div
            v-if="exportForm.estatus_ids.length === 0"
            class="text-negative text-caption q-mt-xs flex items-center"
          >
            <q-icon name="error" size="16px" class="q-mr-xs" />
            Debe seleccionar al menos un estatus para exportar.
          </div>
        </div>
      </q-card-section>

      <q-separator />

      <q-card-actions align="right" class="bg-grey-1 q-pa-sm">
        <q-btn
          flat
          label="Cancelar"
          color="grey-8"
          v-close-popup
          :disable="exportingExcel"
        />
        <q-btn
          unelevated
          color="positive"
          icon="download"
          label="Descargar Excel"
          class="text-weight-bold q-px-md"
          :loading="exportingExcel"
          :disable="exportForm.estatus_ids.length === 0"
          @click="downloadExcelReport"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref, watch } from "vue";
import { date, useQuasar } from "quasar";
import { sendRequest } from "src/boot/functions";

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  estatusOptions: { type: Array, default: () => [] },
  filterForm: { type: Object, default: () => ({}) },
  onlyMyUnit: { type: Boolean, default: false },
});

const emit = defineEmits(["update:modelValue"]);
const $q = useQuasar();

const exportingExcel = ref(false);
const exportForm = ref({
  periodo: "esta_semana",
  tipo_solicitud: "ambas",
  estatus_ids: [],
  fecha_desde: date.formatDate(new Date(), "YYYY-MM-DD"),
  fecha_hasta: date.formatDate(new Date(), "YYYY-MM-DD"),
});

const selectAllExportEstatus = () => {
  exportForm.value.estatus_ids = (props.estatusOptions || []).map((o) => o.id);
};

watch(
  () => props.modelValue,
  (open) => {
    if (!open) return;
    exportForm.value.periodo = "esta_semana";
    exportForm.value.tipo_solicitud = "ambas";
    selectAllExportEstatus();
    exportForm.value.fecha_desde = date.formatDate(new Date(), "YYYY-MM-DD");
    exportForm.value.fecha_hasta = date.formatDate(new Date(), "YYYY-MM-DD");
  },
  { immediate: true }
);

const downloadExcelReport = async () => {
  if (
    !Array.isArray(exportForm.value.estatus_ids) ||
    exportForm.value.estatus_ids.length === 0
  ) {
    $q.notify({
      type: "warning",
      message: "Debe seleccionar al menos un estatus para exportar.",
      position: "top",
    });
    return;
  }

  if (exportForm.value.periodo === "rango") {
    if (!exportForm.value.fecha_desde || !exportForm.value.fecha_hasta) {
      $q.notify({
        type: "warning",
        message: "Seleccione la fecha de inicio y fecha fin para el rango.",
        position: "top",
      });
      return;
    }
    if (exportForm.value.fecha_desde > exportForm.value.fecha_hasta) {
      $q.notify({
        type: "warning",
        message: "La fecha desde no puede ser mayor que la fecha hasta.",
        position: "top",
      });
      return;
    }
  }

  exportingExcel.value = true;
  try {
    const isAutomaticaExport =
      exportForm.value.tipo_solicitud === "automaticas"
        ? true
        : exportForm.value.tipo_solicitud === "manuales"
        ? false
        : null;

    const payload = {
      ...props.filterForm,
      is_automatica: isAutomaticaExport,
      tipo_solicitud: exportForm.value.tipo_solicitud,
      estatus_id: exportForm.value.estatus_ids,
      estatus_ids: exportForm.value.estatus_ids,
      periodo: exportForm.value.periodo,
      fecha_desde:
        exportForm.value.periodo === "rango"
          ? exportForm.value.fecha_desde
          : null,
      fecha_hasta:
        exportForm.value.periodo === "rango"
          ? exportForm.value.fecha_hasta
          : null,
      only_my_unit: props.onlyMyUnit,
    };

    const res = await sendRequest(
      "POST",
      payload,
      "/api/gasolina/export-excel",
      ""
    );

    if (res && res.file_base64) {
      const byteCharacters = atob(res.file_base64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.href = url;
      link.setAttribute(
        "download",
        res.file_name ||
          `Reporte_Dispersiones_Gasolina_${date.formatDate(
            new Date(),
            "YYYY-MM-DD"
          )}.xlsx`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      $q.notify({
        type: "positive",
        message: "Reporte en Excel descargado correctamente.",
        position: "top",
      });
      emit("update:modelValue", false);
    }
  } catch (error) {
    console.error("Error al exportar reporte en Excel:", error);
  } finally {
    exportingExcel.value = false;
  }
};
</script>
