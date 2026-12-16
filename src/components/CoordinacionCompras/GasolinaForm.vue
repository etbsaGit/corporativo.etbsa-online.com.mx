<template>
  <q-form ref="myForm" greedy class="q-pa-xs">
    <!-- Encabezado / Título del Formulario -->
    <div
      class="text-subtitle1 text-weight-bold text-primary q-mb-sm flex items-center justify-between"
    >
      <div class="flex items-center">
        <q-icon
          name="local_gas_station"
          size="sm"
          class="q-mr-xs text-amber-9"
        />
        Datos de la Solicitud de Dispersión de Gasolina
      </div>
    </div>

    <q-card flat bordered class="bg-grey-1 q-mb-md">
      <q-card-section class="q-pa-md">
        <div class="row q-col-gutter-md">
          <!-- 1. Vehículo / Unidad -->
          <div class="col-12 col-md-6">
            <q-select
              v-model="formGasolina.vehicle_id"
              :options="filteredVehicles"
              label="Unidad / Vehículo *"
              option-value="id"
              :option-label="
                (v) =>
                  v
                    ? `${v.placas || 'S/P'} - ${getVehicleNombre(v)} (${
                        v.serie || 'Sin serie'
                      })`
                    : ''
              "
              emit-value
              map-options
              :use-input="!fixedVehicleId"
              input-debounce="0"
              @filter="filterVehiclesFn"
              outlined
              dense
              options-dense
              :clearable="!fixedVehicleId"
              :disable="!!fixedVehicleId"
              :loading="checkingChecklist"
              bg-color="white"
              :rules="[(val) => !!val || 'Seleccione una unidad']"
            >
              <template v-slot:prepend>
                <q-icon name="directions_car" color="primary" />
              </template>
              <template v-slot:option="scope">
                <q-item v-bind="scope.itemProps">
                  <q-item-section>
                    <q-item-label class="text-weight-bold">
                      {{ scope.opt.placas || "Sin placa" }}
                      <span class="text-caption text-grey-7 q-ml-xs">
                        ({{ getVehicleNombre(scope.opt) || "Unidad" }})
                      </span>
                    </q-item-label>
                    <q-item-label caption>
                      Serie: {{ scope.opt.serie || "N/A" }} &bull; Sucursal:
                      {{ getEntitySucursalNombre(scope.opt) || "N/A" }} &bull;
                      Depto:
                      {{ getEntityDepartamentoNombre(scope.opt) || "N/A" }}
                    </q-item-label>
                  </q-item-section>
                  <q-item-section side>
                    <q-badge color="orange-9" outline>
                      Último KM: {{ formatKm(getVehicleUltimoKm(scope.opt)) }}
                    </q-badge>
                  </q-item-section>
                </q-item>
              </template>
            </q-select>

            <!-- Indicador de Último Kilometraje de la Unidad -->
            <div
              v-if="selectedVehicle"
              class="q-mt-xs q-px-sm q-py-xs rounded-borders bg-amber-1 text-amber-10 row items-center justify-between border-amber"
            >
              <div class="text-caption text-weight-medium flex items-center">
                <q-icon name="speed" size="16px" class="q-mr-xs" />
                Último kilometraje registrado ({{
                  selectedVehicle.placas || "S/P"
                }}):
                <q-badge
                  v-if="getEntityDepartamentoNombre(selectedVehicle)"
                  color="primary"
                  outline
                  class="q-ml-xs"
                >
                  Depto: {{ getEntityDepartamentoNombre(selectedVehicle) }}
                </q-badge>
              </div>
              <div class="text-subtitle2 text-weight-bolder">
                {{
                  ultimoKmUnidad > 0
                    ? formatKm(ultimoKmUnidad)
                    : "Sin registro previo (0 km)"
                }}
              </div>
            </div>

            <!-- Aviso para Admin / Coordinador de compras / Director administrativo cuando falta checklist -->
            <div
              v-if="
                selectedVehicle &&
                selectedVehicleChecklistMissing &&
                canBypassChecklistBlock
              "
              class="q-mt-xs q-px-sm q-py-xs rounded-borders bg-deep-orange-1 text-deep-orange-10 row items-center justify-between no-wrap q-gutter-x-xs border-deep-orange"
            >
              <div class="row items-center no-wrap q-gutter-x-xs">
                <q-icon
                  name="warning_amber"
                  size="18px"
                  color="deep-orange-9"
                />
                <span class="text-caption text-weight-medium">
                  Este vehículo aún no tiene realizado el checklist físico del
                  trimestre actual (T{{ serverTrimestreActual }} -
                  {{ serverAnioActual }}).
                </span>
              </div>
            </div>
          </div>

          <!-- 2. Kilometraje de Carga (KM Evento) -->
          <div class="col-12 col-sm-6 col-md-3">
            <q-input
              v-model.number="formGasolina.km_evento"
              type="number"
              :min="ultimoKmUnidad > 0 ? ultimoKmUnidad : 0"
              label="Kilometraje Actual (KM) *"
              suffix="km"
              outlined
              dense
              bg-color="white"
              reactive-rules
              :rules="[validateKm]"
            >
              <template v-slot:prepend>
                <q-icon name="speed" color="orange-8" />
              </template>
            </q-input>
          </div>

          <!-- 3. Litros Solicitados -->
          <div class="col-12 col-sm-6 col-md-3">
            <q-input
              v-model.number="formGasolina.lts_solicitados"
              type="number"
              min="1"
              label="Litros Solicitados (Lts) *"
              suffix="L"
              outlined
              dense
              bg-color="white"
              reactive-rules
              :rules="[validateLitros]"
            >
              <template v-slot:prepend>
                <q-icon name="local_gas_station" color="amber-10" />
              </template>
            </q-input>
          </div>

          <!-- 4. Empleado Solicitante -->
          <div class="col-12 col-sm-6 col-md-4">
            <q-select
              v-model="formGasolina.solicitado_por"
              :options="filteredEmpleados"
              label="Empleado Solicitante"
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
              :disable="!canChangeSolicitante"
            >
              <template v-slot:prepend>
                <q-avatar
                  v-if="selectedSolicitante"
                  size="26px"
                  color="grey-3"
                  text-color="grey-7"
                >
                  <img
                    v-if="getEmpleadoPicture(selectedSolicitante)"
                    :src="getEmpleadoPicture(selectedSolicitante)"
                    :alt="selectedSolicitante.nombreCompleto"
                    style="object-fit: cover"
                  />
                  <q-icon v-else name="person" size="18px" />
                </q-avatar>
                <q-icon v-else name="person" color="grey-7" />
              </template>
              <template v-slot:option="scope">
                <q-item v-bind="scope.itemProps">
                  <q-item-section avatar>
                    <q-avatar size="34px" color="grey-3" text-color="grey-7">
                      <img
                        v-if="getEmpleadoPicture(scope.opt)"
                        :src="getEmpleadoPicture(scope.opt)"
                        :alt="scope.opt.nombreCompleto"
                        style="object-fit: cover"
                      />
                      <q-icon v-else name="person" size="20px" />
                    </q-avatar>
                  </q-item-section>
                  <q-item-section>
                    <q-item-label class="text-weight-medium">
                      {{ scope.opt.nombreCompleto }}
                    </q-item-label>
                    <q-item-label
                      v-if="
                        getEntityDepartamentoNombre(scope.opt) ||
                        getEntitySucursalNombre(scope.opt)
                      "
                      caption
                    >
                      {{
                        [
                          getEntityDepartamentoNombre(scope.opt),
                          getEntitySucursalNombre(scope.opt),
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
          </div>

          <!-- 5. Fecha Requerida de Dispersión -->
          <div class="col-12 col-sm-6 col-md-4">
            <q-input
              v-model="formGasolina.fecha_requerida"
              type="date"
              label="Fecha Requerida *"
              stack-label
              outlined
              dense
              bg-color="white"
              :rules="[
                (val) =>
                  !!val ||
                  'Indique la fecha en que se necesita la dispersión',
              ]"
            >
              <template v-slot:prepend>
                <q-icon name="event_available" color="primary" />
              </template>
            </q-input>
          </div>

          <!-- 6. URL del Recorrido (Google Maps) -->
          <div class="col-12 col-sm-6 col-md-4">
            <q-input
              ref="recorridoUrlInput"
              v-model="formGasolina.recorrido_url"
              type="url"
              :label="
                isRecorridoUrlRequired
                  ? 'URL del Recorrido (Google Maps) * (Obligatorio para depto. Servicio)'
                  : 'URL del Recorrido (Google Maps) (Opcional)'
              "
              placeholder="Ej. https://maps.app.goo.gl/... o https://www.google.com/maps/dir/..."
              outlined
              dense
              clearable
              bg-color="white"
              reactive-rules
              :rules="[validateRecorridoUrl]"
            >
              <template v-slot:prepend>
                <q-icon name="route" color="positive" />
              </template>
              <template v-slot:append>
                <q-btn
                  v-if="isValidHttpUrl(formGasolina.recorrido_url)"
                  flat
                  round
                  dense
                  color="primary"
                  icon="open_in_new"
                  type="a"
                  :href="formGasolina.recorrido_url"
                  target="_blank"
                >
                  <q-tooltip>Abrir recorrido en Google Maps</q-tooltip>
                </q-btn>
              </template>
            </q-input>
          </div>

          <!-- 7. Distribución de Cargos (Sucursal y Departamento) -->
          <div class="col-12">
            <q-card
              flat
              bordered
              class="bg-white"
              :class="cargosError ? 'border-negative' : ''"
            >
              <q-card-section class="q-pa-sm">
                <div
                  class="row items-center justify-between q-mb-sm q-gutter-xs"
                >
                  <div
                    class="text-subtitle2 text-weight-bold text-primary flex items-center"
                  >
                    <q-icon name="account_balance" size="18px" class="q-mr-xs" />
                    Cargos (Sucursal / Departamento y Porcentaje) *
                  </div>
                  <div class="row items-center q-gutter-sm">
                    <q-btn
                      v-if="isAllSucursalesMode"
                      unelevated
                      no-caps
                      size="sm"
                      color="negative"
                      text-color="white"
                      icon="delete_sweep"
                      label="Quitar todas"
                      class="text-weight-bold q-px-md"
                      @click="clearAllCargos"
                    />
                    <q-btn
                      v-if="formGasolina.cargos.length > 1"
                      unelevated
                      no-caps
                      size="sm"
                      color="primary"
                      text-color="white"
                      icon="balance"
                      label="Dividir equitativamente"
                      class="text-weight-bold q-px-md"
                      @click="repartirPorcentajesEquitativamente"
                    />
                    <q-badge
                      v-if="formGasolina.cargos.length > 0"
                      :color="isTotalPorcentajeValido ? 'positive' : 'negative'"
                      class="q-px-sm q-py-xs text-weight-bold"
                    >
                      Total: {{ formatPorcentaje(totalPorcentajeCargos) }}%
                      <span
                        v-if="!isTotalPorcentajeValido"
                        class="q-ml-xs"
                      >
                        ({{
                          totalPorcentajeCargos < 100
                            ? `Falta ${formatPorcentaje(
                                100 - totalPorcentajeCargos
                              )}%`
                            : `Excede ${formatPorcentaje(
                                totalPorcentajeCargos - 100
                              )}%`
                        }})
                      </span>
                    </q-badge>
                  </div>
                </div>

                <!-- Selector para agregar cargo -->
                <div class="row q-col-gutter-sm items-center">
                  <div class="col-12 col-sm-5">
                    <q-select
                      v-model="cargoDraft.sucursal_id"
                      :options="filteredSucursalesCargo"
                      label="Sucursal Cargo"
                      option-value="id"
                      option-label="nombre"
                      emit-value
                      map-options
                      use-input
                      input-debounce="0"
                      @filter="filterSucursalesCargoFn"
                      @update:model-value="onDraftSucursalChange"
                      outlined
                      dense
                      options-dense
                      clearable
                      bg-color="white"
                    >
                      <template v-slot:prepend>
                        <q-icon
                          :name="isDraftTodasSucursales ? 'domain' : 'store'"
                          :color="isDraftTodasSucursales ? 'primary' : 'grey-7'"
                        />
                      </template>
                      <template v-slot:option="scope">
                        <q-item v-bind="scope.itemProps">
                          <q-item-section avatar style="min-width: 28px">
                            <q-icon
                              :name="
                                scope.opt.id === TODAS_SUCURSALES_VALUE
                                  ? 'domain'
                                  : 'store'
                              "
                              :color="
                                scope.opt.id === TODAS_SUCURSALES_VALUE
                                  ? 'primary'
                                  : 'grey-7'
                              "
                              size="18px"
                            />
                          </q-item-section>
                          <q-item-section>
                            <q-item-label
                              :class="
                                scope.opt.id === TODAS_SUCURSALES_VALUE
                                  ? 'text-weight-bold text-primary'
                                  : ''
                              "
                            >
                              {{ scope.opt.nombre }}
                            </q-item-label>
                            <q-item-label
                              v-if="scope.opt.id === TODAS_SUCURSALES_VALUE"
                              caption
                            >
                              Aplica a todas las sucursales sin departamento
                            </q-item-label>
                          </q-item-section>
                        </q-item>
                      </template>
                    </q-select>
                  </div>

                  <div class="col-12 col-sm-5">
                    <q-select
                      v-model="cargoDraft.depto_id"
                      :options="filteredDeptosCargo"
                      :label="
                        isDraftTodasSucursales
                          ? 'Sin departamento (Todas las Sucursales)'
                          : cargoDraft.sucursal_id
                          ? 'Departamento Cargo *'
                          : 'Seleccione primero una sucursal'
                      "
                      option-value="id"
                      option-label="nombre"
                      emit-value
                      map-options
                      use-input
                      input-debounce="0"
                      @filter="filterDeptosCargoFn"
                      :disable="
                        !cargoDraft.sucursal_id || isDraftTodasSucursales
                      "
                      outlined
                      dense
                      options-dense
                      clearable
                      bg-color="white"
                    >
                      <template v-slot:prepend>
                        <q-icon name="apartment" color="grey-7" />
                      </template>
                      <template v-slot:no-option>
                        <q-item>
                          <q-item-section class="text-grey">
                            No hay departamentos registrados para esta sucursal
                          </q-item-section>
                        </q-item>
                      </template>
                    </q-select>
                  </div>

                  <div class="col-12 col-sm-2">
                    <q-btn
                      unelevated
                      color="primary"
                      icon="add"
                      label="Agregar"
                      class="full-width"
                      :disable="!canAddCargo"
                      @click="addCargoItem"
                    />
                  </div>
                </div>

                <!-- Lista de cargos agregados -->
                <div
                  v-if="formGasolina.cargos.length > 0"
                  class="q-mt-sm column q-gutter-xs"
                >
                  <div
                    v-for="(cargo, idx) in formGasolina.cargos"
                    :key="`${cargo.sucursal_id}-${cargo.depto_id ?? 'all'}`"
                    class="row items-center justify-between q-pa-xs q-px-sm bg-grey-1 rounded-borders"
                    style="border: 1px solid #e0e0e0"
                  >
                    <div class="col-12 col-sm-7 row items-center q-gutter-xs">
                      <q-badge color="primary" outline class="text-weight-bold">
                        #{{ idx + 1 }}
                      </q-badge>
                      <q-icon name="store" size="16px" color="grey-7" />
                      <span class="text-weight-medium text-grey-9">
                        {{ getCargoSucursalNombre(cargo) }}
                      </span>
                      <template v-if="cargo.depto_id">
                        <span class="text-grey-6">/</span>
                        <q-icon name="apartment" size="16px" color="grey-7" />
                        <span class="text-grey-8">
                          {{ getCargoDeptoNombre(cargo) }}
                        </span>
                      </template>
                      <q-badge
                        v-else
                        color="blue-grey-2"
                        text-color="blue-grey-9"
                        class="text-caption"
                      >
                        Sin departamento
                      </q-badge>
                    </div>

                    <div
                      class="col-12 col-sm-5 row items-center justify-end q-gutter-xs q-mt-xs q-mt-sm-none"
                    >
                      <q-input
                        v-model.number="cargo.porcentaje"
                        type="number"
                        step="0.01"
                        min="0.01"
                        max="100"
                        suffix="%"
                        label="Porcentaje"
                        outlined
                        dense
                        bg-color="white"
                        style="width: 130px"
                        :readonly="formGasolina.cargos.length === 1"
                        @update:model-value="onCargoPorcentajeInput"
                      />
                      <q-btn
                        v-if="!isAllSucursalesMode"
                        flat
                        round
                        dense
                        color="negative"
                        icon="delete"
                        @click="removeCargoItem(idx)"
                      >
                        <q-tooltip>Quitar cargo</q-tooltip>
                      </q-btn>
                    </div>
                  </div>
                </div>

                <div
                  v-else
                  class="q-mt-sm q-pa-sm rounded-borders bg-grey-1 text-caption text-grey-7 text-center"
                  style="border: 1px dashed #bdbdbd"
                >
                  Seleccione una sucursal y un departamento y haga clic en
                  <strong>Agregar</strong>. Si solo agrega uno, se asignará el
                  <strong>100%</strong> automáticamente.
                </div>

                <div
                  v-if="cargosError"
                  class="text-negative text-caption q-mt-xs flex items-center"
                >
                  <q-icon name="error" size="16px" class="q-mr-xs" />
                  {{ cargosError }}
                </div>
              </q-card-section>
            </q-card>
          </div>

          <!-- 9. Foto del Kilometraje Real (PNG o JPG) -->
          <div class="col-12 col-md-5">
            <q-file
              v-model="fotoFile"
              label="Foto del Kilometraje Real (PNG / JPG) *"
              accept=".png,.jpg,.jpeg,image/png,image/jpeg"
              outlined
              dense
              clearable
              bg-color="white"
              reactive-rules
              :rules="[validateFotoKm]"
              @update:model-value="onFotoSelected"
              @rejected="onFotoRejected"
            >
              <template v-slot:prepend>
                <q-icon name="photo_camera" color="amber-10" />
              </template>
            </q-file>

            <!-- Previsualización de la foto -->
            <div
              v-if="fotoPreviewUrl"
              class="q-mt-xs q-pa-xs bg-white rounded-borders border-amber row items-center justify-between"
            >
              <div class="row items-center q-gutter-x-sm">
                <q-img
                  :src="fotoPreviewUrl"
                  style="width: 56px; height: 42px"
                  fit="cover"
                  class="rounded-borders cursor-pointer shadow-1"
                  @click="showPreviewDialog = true"
                />
                <div>
                  <div class="text-caption text-weight-bold text-primary">
                    Evidencia de KM lista
                  </div>
                  <q-btn
                    flat
                    dense
                    no-caps
                    size="xs"
                    color="primary"
                    icon="zoom_in"
                    label="Ver imagen completa"
                    @click="showPreviewDialog = true"
                  />
                </div>
              </div>
              <q-btn
                flat
                round
                dense
                size="sm"
                color="negative"
                icon="delete"
                @click="clearFotoKm"
              >
                <q-tooltip>Quitar foto del kilometraje</q-tooltip>
              </q-btn>
            </div>
          </div>

          <!-- 10. Empleados a Notificar (Con Correo Institucional) -->
          <div class="col-12 col-md-7">
            <q-select
              v-model="formGasolina.notificados_ids"
              :options="filteredEmpleadosNotificables"
              label="Notificar también a otros empleados (Opcional)"
              hint="Los encargados de sucursal/depto se agregan automáticamente abajo"
              option-value="id"
              :option-label="
                (e) =>
                  e
                    ? `${e.nombreCompleto || ''} (${e.correo_institucional || ''})`
                    : ''
              "
              emit-value
              map-options
              multiple
              use-chips
              use-input
              input-debounce="0"
              @filter="filterEmpleadosNotificablesFn"
              outlined
              dense
              options-dense
              clearable
              bg-color="white"
            >
              <template v-slot:prepend>
                <q-icon name="forward_to_inbox" color="primary" />
              </template>
              <template v-slot:option="scope">
                <q-item v-bind="scope.itemProps">
                  <q-item-section avatar>
                    <q-avatar size="30px" color="grey-3" text-color="grey-7">
                      <img
                        v-if="getEmpleadoPicture(scope.opt)"
                        :src="getEmpleadoPicture(scope.opt)"
                        :alt="scope.opt.nombreCompleto"
                        style="object-fit: cover"
                      />
                      <q-icon v-else name="person" size="18px" />
                    </q-avatar>
                  </q-item-section>
                  <q-item-section>
                    <q-item-label class="text-weight-medium">
                      {{ scope.opt.nombreCompleto }}
                    </q-item-label>
                    <q-item-label caption class="text-primary">
                      {{ scope.opt.correo_institucional }}
                    </q-item-label>
                  </q-item-section>
                </q-item>
              </template>
            </q-select>
          </div>

          <!-- Lista de Notificados (Automáticos + Adicionales) -->
          <div class="col-12">
            <q-card flat bordered class="bg-white">
              <q-card-section class="q-pa-sm">
                <div class="row items-center justify-between q-mb-xs">
                  <div
                    class="text-subtitle2 text-weight-bold text-primary flex items-center"
                  >
                    <q-icon
                      name="notifications_active"
                      size="18px"
                      class="q-mr-xs"
                    />
                    Lista de Notificados
                  </div>
                  <q-badge
                    :color="
                      allNotificadosPreview.length > 0 ? 'primary' : 'grey-6'
                    "
                    class="q-px-sm q-py-xs text-weight-bold"
                  >
                    {{ allNotificadosPreview.length }}
                    {{
                      allNotificadosPreview.length === 1
                        ? "notificado"
                        : "notificados"
                    }}
                  </q-badge>
                </div>

                <div
                  v-if="allNotificadosPreview.length > 0"
                  class="column q-gutter-xs"
                >
                  <div
                    v-for="item in allNotificadosPreview"
                    :key="item.id"
                    class="row items-center justify-between q-pa-xs q-px-sm bg-grey-1 rounded-borders"
                    style="border: 1px solid #e0e0e0"
                  >
                    <div class="row items-center q-gutter-x-sm">
                      <q-avatar size="30px" color="grey-3" text-color="grey-7">
                        <img
                          v-if="item.picture"
                          :src="item.picture"
                          :alt="item.nombreCompleto"
                          style="object-fit: cover"
                        />
                        <q-icon v-else name="person" size="18px" />
                      </q-avatar>
                      <div>
                        <div
                          class="text-caption text-weight-bold text-grey-9"
                        >
                          {{ item.nombreCompleto }}
                        </div>
                        <div class="text-caption text-grey-7">
                          <span v-if="item.correo_institucional">
                            {{ item.correo_institucional }}
                          </span>
                          <span v-else class="text-warning text-weight-medium">
                            Sin correo institucional registrado
                          </span>
                        </div>
                      </div>
                    </div>

                    <div
                      class="row items-center q-gutter-xs justify-end q-mt-xs q-mt-sm-none"
                    >
                      <q-badge
                        v-for="(motivo, mIdx) in item.motivos"
                        :key="mIdx"
                        :color="
                          motivo === 'Adicional' ? 'teal-7' : 'blue-grey-7'
                        "
                        outline
                        class="text-caption"
                      >
                        {{ motivo }}
                      </q-badge>
                    </div>
                  </div>
                </div>

                <div
                  v-else
                  class="q-pa-xs text-caption text-grey-6 text-center"
                >
                  Al seleccionar solicitante y agregar cargos, aquí aparecerán
                  los encargados que serán notificados automáticamente.
                </div>
              </q-card-section>
            </q-card>
          </div>

          <!-- 11. Notas / Observaciones -->
          <div class="col-12">
            <q-input
              v-model="formGasolina.notas"
              type="textarea"
              rows="3"
              :label="
                hasNotificados
                  ? 'Notas u Observaciones * (Obligatorio al notificar a otros empleados)'
                  : 'Notas u Observaciones (Opcional)'
              "
              placeholder="Ej. Dispersión semanal de gasolina para ruta..."
              outlined
              dense
              bg-color="white"
              reactive-rules
              :rules="[validateNotas]"
            >
              <template v-slot:prepend>
                <q-icon name="notes" color="grey-7" />
              </template>
            </q-input>
          </div>
        </div>
      </q-card-section>
    </q-card>

    <!-- Modal para previsualizar foto del kilometraje -->
    <q-dialog v-model="showPreviewDialog">
      <q-card style="width: 720px; max-width: 95vw">
        <q-card-section
          class="row items-center justify-between bg-primary text-white q-py-sm"
        >
          <div class="text-subtitle1 text-weight-bold flex items-center">
            <q-icon name="photo_camera" class="q-mr-xs" size="20px" />
            Foto del Kilometraje ({{ formatKm(formGasolina.km_evento || 0) }})
          </div>
          <q-btn icon="close" flat round dense v-close-popup />
        </q-card-section>
        <q-card-section class="q-pa-sm bg-grey-10 flex flex-center">
          <img
            v-if="fotoPreviewUrl"
            :src="fotoPreviewUrl"
            alt="Foto Kilometraje"
            style="max-width: 100%; max-height: 75vh; object-fit: contain"
          />
        </q-card-section>
      </q-card>
    </q-dialog>
  </q-form>

  <!-- Modal Bloqueante: Vehículo sin Checklist del Trimestre Actual (Usuarios estándar) -->
  <q-dialog v-model="showChecklistBlockedModal" persistent>
    <q-card
      style="width: 500px; max-width: 95vw"
      class="q-pa-none"
      aria-labelledby="checklist-blocked-title"
    >
      <q-card-section class="bg-deep-orange-8 text-white q-py-sm">
        <div class="row items-center no-wrap">
          <q-avatar
            icon="fact_check"
            color="white"
            text-color="deep-orange-8"
            size="md"
            class="q-mr-sm"
          />
          <div class="col">
            <div
              id="checklist-blocked-title"
              class="text-subtitle1 text-weight-bold leading-tight"
            >
              Checklist Trimestral Pendiente
            </div>
            <div class="text-caption text-orange-1">
              Trimestre {{ serverTrimestreActual }} ({{ serverAnioActual }})
            </div>
          </div>
        </div>
      </q-card-section>

      <q-separator />

      <q-card-section class="q-pa-md q-gutter-y-sm">
        <div
          v-if="checklistModalVehicle"
          class="q-pa-sm rounded-borders bg-orange-1 border-deep-orange row items-center justify-between"
        >
          <div class="row items-center q-gutter-x-sm">
            <q-badge color="primary" class="text-weight-bold q-px-sm q-py-xs">
              {{ checklistModalVehicle.placas || "S/P" }}
            </q-badge>
            <span class="text-body2 text-weight-bold text-grey-9">
              {{ getVehicleNombre(checklistModalVehicle) }}
            </span>
          </div>
          <q-badge color="deep-orange-8" outline class="text-weight-bold">
            Sin checklist T{{ serverTrimestreActual }}
          </q-badge>
        </div>

        <div class="text-body2 text-grey-9">
          No se puede realizar la solicitud de gasolina debido a que primero se
          debe realizar el
          <strong>checklist de documentos físicos del trimestre actual</strong>
          (T{{ serverTrimestreActual }} - {{ serverAnioActual }}) de la unidad.
        </div>

        <div class="text-caption text-grey-7">
          Documentos a verificar en físico: Placa delantera, Placa trasera,
          Tarjeta de circulación y Verificación.
        </div>
      </q-card-section>

      <q-separator />

      <q-card-actions align="right" class="q-pa-sm bg-grey-2 q-gutter-x-sm">
        <q-btn
          flat
          label="Cerrar"
          color="grey-8"
          @click="handleCloseBlockedModal"
        />
        <q-btn
          unelevated
          autofocus
          color="primary"
          icon="fact_check"
          label="Realizar Checklist"
          class="text-weight-bold q-px-md"
          @click="openChecklistFormFromBlocked"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- Modal Informativo: Vehículo sin Checklist (Admin / Coordinador de compras / Director administrativo) -->
  <q-dialog v-model="showChecklistWarningModal">
    <q-card
      style="width: 500px; max-width: 95vw"
      class="q-pa-none"
      aria-labelledby="checklist-warning-title"
    >
      <q-card-section class="bg-amber-9 text-white q-py-sm">
        <div class="row items-center no-wrap">
          <q-avatar
            icon="warning_amber"
            color="white"
            text-color="amber-9"
            size="md"
            class="q-mr-sm"
          />
          <div class="col">
            <div
              id="checklist-warning-title"
              class="text-subtitle1 text-weight-bold leading-tight"
            >
              Aviso: Checklist Trimestral Pendiente
            </div>
            <div class="text-caption text-amber-1">
              Trimestre {{ serverTrimestreActual }} ({{ serverAnioActual }})
            </div>
          </div>
          <q-btn
            icon="close"
            aria-label="Cerrar"
            flat
            round
            dense
            v-close-popup
          />
        </div>
      </q-card-section>

      <q-separator />

      <q-card-section class="q-pa-md q-gutter-y-sm">
        <div
          v-if="checklistModalVehicle"
          class="q-pa-sm rounded-borders bg-amber-1 border-amber row items-center justify-between"
        >
          <div class="row items-center q-gutter-x-sm">
            <q-badge color="primary" class="text-weight-bold q-px-sm q-py-xs">
              {{ checklistModalVehicle.placas || "S/P" }}
            </q-badge>
            <span class="text-body2 text-weight-bold text-grey-9">
              {{ getVehicleNombre(checklistModalVehicle) }}
            </span>
          </div>
          <q-badge color="amber-10" outline class="text-weight-bold">
            Pendiente T{{ serverTrimestreActual }}
          </q-badge>
        </div>

        <div class="text-body2 text-grey-9">
          Este vehículo aún no tiene realizado el
          <strong>checklist de documentos físicos del trimestre actual</strong>
          (T{{ serverTrimestreActual }} - {{ serverAnioActual }}).
        </div>

        <div class="text-caption text-grey-7">
          Por tu perfil puedes continuar con el registro de la solicitud de
          gasolina.
        </div>
      </q-card-section>

      <q-separator />

      <q-card-actions align="right" class="q-pa-sm bg-grey-2">
        <q-btn
          unelevated
          autofocus
          color="primary"
          label="Continuar"
          class="text-weight-bold q-px-md"
          v-close-popup
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- Modal Formulario: Realizar Checklist Físico del Trimestre Actual -->
  <q-dialog v-model="showChecklistFormModal" persistent>
    <q-card
      style="width: 680px; max-width: 96vw"
      class="q-pa-none"
      aria-labelledby="checklist-form-title"
    >
      <q-card-section class="bg-primary text-white q-py-sm">
        <div class="row items-center no-wrap">
          <q-avatar
            icon="fact_check"
            color="white"
            text-color="primary"
            size="md"
            class="q-mr-sm"
          />
          <div class="col">
            <div id="checklist-form-title" class="text-h6 leading-tight">
              Realizar Checklist Trimestral (T{{ serverTrimestreActual }} -
              {{ serverAnioActual }})
            </div>
            <div class="text-caption text-blue-1">
              Verifique físicamente los documentos y placas de la unidad
            </div>
          </div>
          <q-btn
            icon="close"
            aria-label="Cerrar"
            flat
            round
            dense
            @click="handleCancelChecklistForm"
          />
        </div>
      </q-card-section>

      <q-separator />

      <q-form ref="checklistFormRef" @submit="submitChecklist">
        <q-card-section
          class="q-pa-md scroll modal-scroll-contain"
          style="max-height: 76vh"
        >
          <!-- Banner de Información Automática (Verificador, Fecha y Trimestre) -->
          <q-card
            flat
            bordered
            class="bg-blue-1 border-blue q-pa-sm q-mb-md"
          >
            <div class="row q-col-gutter-sm items-center">
              <div class="col-12 col-sm-6">
                <div class="text-caption text-grey-7">Verificado por:</div>
                <div
                  class="text-subtitle2 text-weight-bold text-primary row items-center"
                >
                  <q-icon name="person" size="16px" class="q-mr-xs" />
                  {{ currentUserDisplayName }}
                </div>
              </div>
              <div class="col-6 col-sm-3">
                <div class="text-caption text-grey-7">Fecha (Automática):</div>
                <div
                  class="text-subtitle2 text-weight-bold text-dark row items-center"
                >
                  <q-icon
                    name="event"
                    size="16px"
                    class="q-mr-xs text-primary"
                  />
                  {{ formatDisplayDate(serverFechaActual) }}
                </div>
              </div>
              <div class="col-6 col-sm-3">
                <div class="text-caption text-grey-7">Trimestre:</div>
                <q-badge
                  color="indigo-7"
                  class="q-px-sm q-py-xs text-weight-bold"
                >
                  Trimestre {{ serverTrimestreActual }} ({{
                    serverAnioActual
                  }})
                </q-badge>
              </div>
            </div>
          </q-card>

          <!-- 1. Unidad Vehicular a Revisar -->
          <div class="text-subtitle2 text-weight-bold text-primary q-mb-xs">
            1. Unidad Vehicular a Revisar
          </div>
          <q-card
            v-if="checklistTargetVehicle"
            flat
            bordered
            class="bg-grey-1 q-pa-sm q-mb-md"
          >
            <div class="row q-col-gutter-xs text-caption">
              <div class="col-12 col-sm-6">
                <strong>Placas:</strong>
                <q-badge color="primary" class="q-ml-xs text-weight-bold">
                  {{ checklistTargetVehicle.placas || "S/P" }}
                </q-badge>
              </div>
              <div class="col-12 col-sm-6">
                <strong>Serie:</strong>
                {{ checklistTargetVehicle.serie || "N/A" }}
              </div>
              <div class="col-12 col-sm-6">
                <strong>Unidad:</strong>
                {{ getVehicleNombre(checklistTargetVehicle) }}
              </div>
              <div class="col-12 col-sm-6">
                <strong>Sucursal / Depto:</strong>
                {{ checklistTargetVehicle.sucursal?.nombre || "-" }} /
                {{ checklistTargetVehicle.departamento?.nombre || "-" }}
              </div>
              <div
                v-if="checklistTargetVehicle.responsable"
                class="col-12 text-primary text-weight-medium"
              >
                <strong>Responsable asignado:</strong>
                {{ checklistTargetVehicle.responsable.nombreCompleto }}
              </div>
            </div>
          </q-card>

          <!-- 2. Checklist de Documentos en Físico -->
          <div class="row items-center justify-between q-mt-sm q-mb-xs">
            <div class="text-subtitle2 text-weight-bold text-primary">
              2. Checklist de Documentos y Placas en Físico *
            </div>
            <div class="row q-gutter-x-xs">
              <q-btn
                flat
                dense
                size="sm"
                color="positive"
                icon="done_all"
                label="Marcar todos Sí"
                @click="setAllChecklist(true)"
              />
              <q-btn
                flat
                dense
                size="sm"
                color="grey-7"
                icon="remove_done"
                label="Marcar todos No"
                @click="setAllChecklist(false)"
              />
            </div>
          </div>

          <div class="text-caption text-grey-7 q-mb-sm">
            Indique si la unidad cuenta físicamente con cada uno de los
            siguientes elementos:
          </div>

          <div class="column q-gutter-y-sm q-mb-md">
            <q-card
              v-for="(item, idx) in checklistForm.detalles"
              :key="item.documento"
              flat
              bordered
              class="q-pa-sm transition-generic"
              :class="
                item.existencia
                  ? 'bg-green-1 border-positive'
                  : 'bg-red-1 border-negative'
              "
            >
              <div class="row items-center justify-between no-wrap">
                <div class="row items-center no-wrap q-gutter-x-sm">
                  <q-avatar
                    size="34px"
                    :color="item.existencia ? 'positive' : 'negative'"
                    text-color="white"
                    :icon="getDocIcon(item.documento)"
                  />
                  <div>
                    <div class="text-subtitle2 text-weight-bold text-dark">
                      {{ idx + 1 }}. {{ item.documento }}
                    </div>
                    <div class="text-caption text-grey-8">
                      {{ getDocDescription(item.documento) }}
                    </div>
                  </div>
                </div>

                <div class="row items-center q-gutter-x-xs no-wrap">
                  <q-btn-toggle
                    v-model="item.existencia"
                    unelevated
                    rounded
                    dense
                    toggle-color="primary"
                    :options="[
                      {
                        label: 'Sí tiene',
                        value: true,
                        icon: 'check_circle',
                      },
                      {
                        label: 'No tiene',
                        value: false,
                        icon: 'cancel',
                      },
                    ]"
                    :toggle-text-color="'white'"
                    color="white"
                    text-color="grey-8"
                    class="shadow-1"
                  />
                </div>
              </div>
            </q-card>
          </div>

          <!-- 3. Observaciones / Notas -->
          <div class="row items-center justify-between q-mb-xs">
            <div
              class="text-subtitle2 text-weight-bold"
              :class="hasMissingDocuments ? 'text-negative' : 'text-primary'"
            >
              3. Notas u Observaciones
              {{
                hasMissingDocuments
                  ? "(Obligatorio por documento faltante) *"
                  : "(Opcional)"
              }}
            </div>
            <q-badge
              v-if="hasMissingDocuments"
              color="negative"
              class="q-px-sm q-py-xs text-weight-bold"
            >
              <q-icon name="warning" size="13px" class="q-mr-xs" />
              Justificar faltante(s)
            </q-badge>
          </div>
          <q-input
            v-model="checklistForm.notas"
            type="textarea"
            rows="2"
            outlined
            dense
            maxlength="255"
            counter
            :placeholder="
              hasMissingDocuments
                ? 'Describe obligatoriamente el motivo por el cual no se cuenta con el/los documento(s) en físico...'
                : 'Ej. Observaciones sobre el estado físico de las placas, tarjeta de circulación o holograma de verificación...'
            "
            :rules="[
              (val) =>
                !hasMissingDocuments ||
                (val && val.trim().length > 0) ||
                'Debes escribir un comentario explicando por qué falta al menos un documento en físico',
            ]"
          />
        </q-card-section>

        <q-separator />

        <q-card-actions align="right" class="q-pa-sm bg-grey-2">
          <q-btn
            flat
            label="Cancelar"
            color="grey-8"
            @click="handleCancelChecklistForm"
          />
          <q-btn
            unelevated
            type="submit"
            color="primary"
            icon="save"
            label="Guardar Revisión"
            :loading="submittingChecklist"
          />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from "vue";
import { date, useQuasar } from "quasar";
import { useAuthStore } from "src/stores/auth";
import { api } from "src/boot/axios";
import {
  sendRequest,
  checkRole,
  checkPuestoIncludes,
} from "src/boot/functions";

const props = defineProps({
  orden: {
    type: Object,
    default: null,
  },
  catalogs: {
    type: Object,
    default: () => ({}),
  },
  fixedVehicleId: {
    type: [Number, String],
    default: null,
  },
  allowedVehicles: {
    type: Array,
    default: null,
  },
  defaultSolicitanteId: {
    type: [Number, String],
    default: null,
  },
});

const emit = defineEmits(["close-request", "checklist-completed"]);

const authStore = useAuthStore();
const $q = useQuasar();
const myForm = ref(null);
const recorridoUrlInput = ref(null);
const fotoFile = ref(null);
const fotoPreviewUrl = ref(null);
const showPreviewDialog = ref(false);

const DEFAULT_DOCUMENTS = [
  "Placa delantera",
  "Placa trasera",
  "Tarjeta de circulación",
  "Verificación",
];

const serverFechaActual = ref(new Date().toISOString().slice(0, 10));
const serverTrimestreActual = ref(Math.ceil((new Date().getMonth() + 1) / 3));
const serverAnioActual = ref(new Date().getFullYear());
const documentosCatalog = ref([...DEFAULT_DOCUMENTS]);
const canViewAllChecklists = ref(false);
const authAssignedVehicles = ref([]);

const checklistStatusMap = ref(new Map());
const localCompletedChecklists = ref(new Set());
const checkingChecklist = ref(false);
const selectedVehicleChecklistMissing = ref(false);
const blockedByChecklist = ref(false);
const checklistModalVehicle = ref(null);
const showChecklistBlockedModal = ref(false);
const showChecklistWarningModal = ref(false);
const lastWarnedVehicleId = ref(null);

const showChecklistFormModal = ref(false);
const submittingChecklist = ref(false);
const checklistFormRef = ref(null);
const checklistTargetVehicle = ref(null);
const checklistForm = ref({
  vehicle_id: null,
  notas: "",
  detalles: DEFAULT_DOCUMENTS.map((doc) => ({
    documento: doc,
    existencia: true,
  })),
});

let latestCheckSeq = 0;
let checklistContextPromise = null;

const canChangeSolicitante = computed(() => {
  return (
    checkRole("Admin") ||
    checkPuestoIncludes("Coordinador de compras") ||
    checkPuestoIncludes("Director administrativo")
  );
});

const canBypassChecklistBlock = computed(() => {
  return (
    checkRole("Admin") ||
    checkRole("Coordinador de compras") ||
    checkPuestoIncludes("Coordinador de compras") ||
    checkRole("Director administrativo") ||
    checkPuestoIncludes("Director administrativo")
  );
});

const currentUserDisplayName = computed(() => {
  const u = authStore.authUser;
  return u?.empleado?.nombreCompleto || u?.name || "Usuario Actual";
});

const hasMissingDocuments = computed(() => {
  const detalles = Array.isArray(checklistForm.value.detalles)
    ? checklistForm.value.detalles
    : [];
  return detalles.some((d) => !d.existencia);
});

const formatDisplayDate = (dateStr) => {
  if (!dateStr) return "-";
  const clean = String(dateStr).slice(0, 10);
  const parts = clean.split("-");
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return clean;
};

const getDocIcon = (docName) => {
  const lower = (docName || "").toLowerCase();
  if (lower.includes("placa")) return "pin";
  if (lower.includes("tarjeta")) return "badge";
  if (lower.includes("verificaci")) return "verified";
  return "description";
};

const getDocDescription = (docName) => {
  const lower = (docName || "").toLowerCase();
  if (lower.includes("delantera"))
    return "Placa metálica delantera instalada y visible en la unidad";
  if (lower.includes("trasera"))
    return "Placa metálica trasera instalada y visible en la unidad";
  if (lower.includes("tarjeta"))
    return "Tarjeta de circulación física presente dentro del vehículo";
  if (lower.includes("verificaci"))
    return "Certificado / holograma de verificación vehicular en físico";
  return "Documento físico requerido en la unidad";
};

const setAllChecklist = (state) => {
  checklistForm.value.detalles.forEach((d) => {
    d.existencia = Boolean(state);
  });
};

const getDefaultDate = () => {
  return date.formatDate(new Date(), "YYYY-MM-DD");
};

const formatToDateInput = (val) => {
  if (!val) return getDefaultDate();
  if (/^\d{4}-\d{2}-\d{2}/.test(String(val))) {
    return String(val).slice(0, 10);
  }
  const parsed = new Date(val);
  if (isNaN(parsed.getTime())) return getDefaultDate();
  return date.formatDate(parsed, "YYYY-MM-DD");
};

const formGasolina = ref({
  id: null,
  vehicle_id: null,
  km_evento: null,
  lts_solicitados: null,
  lts_dispersados: null,
  fecha_requerida: getDefaultDate(),
  recorrido_url: "",
  foto_km: null,
  remove_foto_km: false,
  notas: "",
  solicitado_por: null,
  cargos: [],
  estatus_id: null,
  notificados_ids: [],
});

const cargoDraft = ref({
  sucursal_id: null,
  depto_id: null,
});
const cargosError = ref("");

const onFotoRejected = () => {
  $q.notify({
    type: "negative",
    message: "Solo se permiten imágenes en formato PNG o JPG.",
    position: "top",
  });
};

const onFotoSelected = (file) => {
  if (!file) {
    formGasolina.value.foto_km = null;
    if (!props.orden?.foto_km_url || formGasolina.value.remove_foto_km) {
      fotoPreviewUrl.value = null;
    } else {
      fotoPreviewUrl.value = props.orden.foto_km_url;
    }
    return;
  }

  const validTypes = ["image/png", "image/jpeg", "image/jpg"];
  const ext = (file.name || "").split(".").pop().toLowerCase();
  if (!validTypes.includes(file.type) && !["png", "jpg", "jpeg"].includes(ext)) {
    onFotoRejected();
    fotoFile.value = null;
    return;
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    const base64Str = e.target?.result;
    formGasolina.value.foto_km = base64Str;
    formGasolina.value.remove_foto_km = false;
    fotoPreviewUrl.value = base64Str;
  };
  reader.readAsDataURL(file);
};

const clearFotoKm = () => {
  fotoFile.value = null;
  formGasolina.value.foto_km = null;
  formGasolina.value.remove_foto_km = true;
  fotoPreviewUrl.value = null;
};

const filteredVehicles = ref([]);
const filteredEmpleados = ref([]);
const filteredEmpleadosNotificables = ref([]);
const filteredSucursalesCargo = ref([]);
const filteredDeptosCargo = ref([]);

const empleadosConCorreo = computed(() => {
  return (props.catalogs?.empleados || []).filter(
    (e) =>
      e &&
      e.correo_institucional &&
      String(e.correo_institucional).trim() !== ""
  );
});

const getVehicleNombre = (veh) => {
  if (!veh) return "";
  if (veh.nombre_unidad && veh.nombre_unidad !== "Unidad") {
    return veh.nombre_unidad;
  }
  const parts = [
    veh.marca?.nombre,
    veh.modelo?.nombre,
    veh.tipo?.nombre,
    veh.version,
  ]
    .map((p) => (p ? String(p).trim() : ""))
    .filter(Boolean);
  if (parts.length > 0) return parts.join(" ");
  return veh.estatus?.nombre || "Unidad";
};

const getVehicleUltimoKm = (veh) => {
  if (!veh) return 0;
  const catVeh = (props.catalogs?.vehicles || []).find(
    (v) => Number(v.id) === Number(veh.id)
  );
  return Math.max(Number(veh.ultimo_km || 0), Number(catVeh?.ultimo_km || 0));
};

const findVehicleById = (vehId) => {
  if (!vehId) return null;
  const targetId = Number(vehId);
  const sources = [
    props.allowedVehicles || [],
    props.catalogs?.vehicles || [],
    authAssignedVehicles.value || [],
  ];
  for (const list of sources) {
    const found = list.find((v) => v && Number(v.id) === targetId);
    if (found) return found;
  }
  return null;
};

const selectedVehicle = computed(() => {
  if (!formGasolina.value.vehicle_id) return null;
  return findVehicleById(formGasolina.value.vehicle_id);
});

const ultimoKmUnidad = computed(() => {
  if (!selectedVehicle.value) return 0;
  return getVehicleUltimoKm(selectedVehicle.value);
});

const validateKm = (val) => {
  if (val === null || val === undefined || val === "") {
    return "El kilometraje es obligatorio";
  }
  const num = Number(val);
  if (isNaN(num) || num < 0) {
    return "Ingrese un kilometraje válido";
  }
  // Si estamos creando o si cambiamos de unidad, validar contra el último KM
  const isEditingSameVehicle =
    props.orden &&
    Number(props.orden.vehicle_id) === Number(formGasolina.value.vehicle_id);
  if (!isEditingSameVehicle && ultimoKmUnidad.value > 0 && num < ultimoKmUnidad.value) {
    return `El kilometraje (${num.toLocaleString()} km) no puede ser menor al último registrado de la unidad (${ultimoKmUnidad.value.toLocaleString()} km)`;
  }
  return true;
};

const validateLitros = (val) => {
  if (val === null || val === undefined || val === "") {
    return "Los litros solicitados son obligatorios";
  }
  const num = Number(val);
  if (isNaN(num) || num <= 0 || !Number.isInteger(num)) {
    return "Ingrese una cantidad entera mayor a 0";
  }
  return true;
};

const isValidHttpUrl = (val) => {
  if (!val || typeof val !== "string") return false;
  try {
    const parsed = new URL(val.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

const normalizeText = (val) =>
  String(val || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

const getDepartamentoNombreById = (deptoId) => {
  if (!deptoId) return "";
  const targetId = Number(deptoId);
  const sources = [props.catalogs?.departamentos || []];
  for (const list of sources) {
    const found = list.find((d) => d && Number(d.id) === targetId);
    if (found?.nombre) return found.nombre;
  }
  return "";
};

const getEntityDepartamentoNombre = (entity) => {
  if (!entity || typeof entity !== "object") return "";
  if (typeof entity.departamento === "string" && entity.departamento.trim()) {
    return entity.departamento;
  }
  if (entity.departamento?.nombre) {
    return entity.departamento.nombre;
  }
  if (entity.departamento_nombre) {
    return entity.departamento_nombre;
  }
  const deptoId = entity.departamento_id || entity.departamento?.id;
  if (deptoId) {
    return getDepartamentoNombreById(deptoId);
  }
  return "";
};

const getSucursalNombreById = (sucId) => {
  if (!sucId) return "";
  const targetId = Number(sucId);
  const sources = [props.catalogs?.sucursales || []];
  for (const list of sources) {
    const found = list.find((s) => s && Number(s.id) === targetId);
    if (found?.nombre) return found.nombre;
  }
  return "";
};

const getEntitySucursalNombre = (entity) => {
  if (!entity || typeof entity !== "object") return "";
  if (typeof entity.sucursal === "string" && entity.sucursal.trim()) {
    return entity.sucursal;
  }
  if (entity.sucursal?.nombre) {
    return entity.sucursal.nombre;
  }
  if (entity.sucursal_nombre) {
    return entity.sucursal_nombre;
  }
  const sucId = entity.sucursal_id || entity.sucursal?.id;
  if (sucId) {
    return getSucursalNombreById(sucId);
  }
  return "";
};

const getEmpleadoPicture = (emp) => {
  if (!emp || typeof emp !== "object") return null;
  const direct =
    emp.picture ||
    emp.picture_url ||
    emp.foto_url ||
    emp.foto ||
    emp.avatar ||
    null;
  if (direct) return direct;

  const empId = Number(emp.id || 0);
  if (!empId) return null;

  if (
    props.orden?.solicitante &&
    Number(props.orden.solicitante.id) === empId &&
    props.orden.solicitante.picture
  ) {
    return props.orden.solicitante.picture;
  }

  if (
    authStore.authUser?.empleado &&
    Number(authStore.authUser.empleado.id) === empId &&
    authStore.authUser.empleado.picture
  ) {
    return authStore.authUser.empleado.picture;
  }

  return null;
};

const selectedSolicitante = computed(() => {
  const solId = formGasolina.value.solicitado_por;
  if (!solId) return null;
  const targetId = Number(solId);
  return (
    (props.catalogs?.empleados || []).find(
      (e) => e && Number(e.id) === targetId
    ) ||
    (props.orden?.solicitante && Number(props.orden.solicitante.id) === targetId
      ? props.orden.solicitante
      : null) ||
    (authStore.authUser?.empleado &&
    Number(authStore.authUser.empleado.id) === targetId
      ? authStore.authUser.empleado
      : null)
  );
});

const isDepartamentoServicio = (entity) => {
  return normalizeText(getEntityDepartamentoNombre(entity)) === "servicio";
};

const isSolicitanteDeptoServicio = computed(() => {
  const solId = formGasolina.value.solicitado_por;
  if (!solId) return false;
  const targetId = Number(solId);

  const candidates = [
    (props.catalogs?.empleados || []).find(
      (e) => e && Number(e.id) === targetId
    ),
    props.orden?.solicitante && Number(props.orden.solicitante.id) === targetId
      ? props.orden.solicitante
      : null,
    authStore.authUser?.empleado &&
    Number(authStore.authUser.empleado.id) === targetId
      ? authStore.authUser.empleado
      : null,
  ].filter(Boolean);

  return candidates.some((emp) => isDepartamentoServicio(emp));
});

const isVehicleDeptoServicio = computed(() => {
  const vehId = formGasolina.value.vehicle_id;
  if (!vehId) return false;
  const targetId = Number(vehId);

  const candidates = [
    selectedVehicle.value,
    (props.allowedVehicles || []).find((v) => v && Number(v.id) === targetId),
    (props.catalogs?.vehicles || []).find(
      (v) => v && Number(v.id) === targetId
    ),
    (authAssignedVehicles.value || []).find(
      (v) => v && Number(v.id) === targetId
    ),
    props.orden?.vehicle && Number(props.orden.vehicle.id) === targetId
      ? props.orden.vehicle
      : null,
  ].filter(Boolean);

  return candidates.some((veh) => isDepartamentoServicio(veh));
});

const isRecorridoUrlRequired = computed(() => {
  return isSolicitanteDeptoServicio.value || isVehicleDeptoServicio.value;
});

watch(isRecorridoUrlRequired, (required) => {
  if (!required) {
    nextTick(() => {
      recorridoUrlInput.value?.resetValidation();
    });
  }
});

const validateRecorridoUrl = (val) => {
  if (!val || !String(val).trim()) {
    if (isRecorridoUrlRequired.value) {
      return "La URL del recorrido en Google Maps es obligatoria cuando el solicitante o la unidad pertenecen al departamento de Servicio";
    }
    return true;
  }
  if (!isValidHttpUrl(val)) {
    return "Ingrese una URL válida que inicie con http:// o https://";
  }
  return true;
};

const validateFotoKm = () => {
  if (
    fotoFile.value ||
    formGasolina.value.foto_km ||
    (props.orden?.foto_km_url && !formGasolina.value.remove_foto_km)
  ) {
    return true;
  }
  return "La foto del kilometraje real es obligatoria";
};

const resolveEmpleadoInfo = (empId, fallbackObj = null) => {
  const id = Number(empId || fallbackObj?.id || 0);
  const fromCatalog = id
    ? (props.catalogs?.empleados || []).find((e) => e && Number(e.id) === id)
    : null;
  const src = fromCatalog || fallbackObj || {};
  const nombre =
    src.nombreCompleto ||
    fallbackObj?.nombreCompleto ||
    [src.nombre, src.apellido_paterno, src.apellido_materno]
      .filter(Boolean)
      .join(" ") ||
    `Empleado #${id}`;
  const correo =
    src.correo_institucional || fallbackObj?.correo_institucional || "";
  const picture =
    getEmpleadoPicture(src) || getEmpleadoPicture(fallbackObj) || null;
  return {
    id,
    nombreCompleto: nombre,
    correo_institucional: correo,
    picture,
  };
};

const autoNotificadosList = computed(() => {
  const map = new Map();

  const addAuto = (empId, empObj, motivo) => {
    const id = Number(empId || empObj?.id || 0);
    if (!id) return;
    if (!map.has(id)) {
      map.set(id, {
        ...resolveEmpleadoInfo(id, empObj),
        motivos: [motivo],
      });
    } else {
      const existing = map.get(id);
      if (!existing.motivos.includes(motivo)) {
        existing.motivos.push(motivo);
      }
    }
  };

  // 1. Encargado de cada sucursal cargo y de cada depto cargo en esa sucursal
  const sucursalesCatalog = props.catalogs?.sucursales_cargo || [];
  (formGasolina.value.cargos || []).forEach((cargo) => {
    const sucId = Number(cargo.sucursal_id || 0);
    const deptoId = Number(cargo.depto_id || 0);

    const sucObj = sucursalesCatalog.find((s) => s && Number(s.id) === sucId);
    if (sucObj && (sucObj.encargado_id || sucObj.encargado?.id)) {
      addAuto(
        sucObj.encargado_id || sucObj.encargado?.id,
        sucObj.encargado || null,
        `Encargado Sucursal (${sucObj.nombre || getCargoSucursalNombre(cargo)})`
      );
    }

    if (deptoId) {
      const deptosSuc = getDeptosForSucursalCargo(sucId);
      const deptoObj =
        deptosSuc.find((d) => d && Number(d.id) === deptoId) ||
        (props.catalogs?.deptos_cargo || []).find(
          (d) => d && Number(d.id) === deptoId
        );
      if (deptoObj && (deptoObj.encargado_id || deptoObj.encargado?.id)) {
        const sucLabel = sucObj?.nombre || getCargoSucursalNombre(cargo);
        const depLabel = deptoObj.nombre || getCargoDeptoNombre(cargo);
        addAuto(
          deptoObj.encargado_id || deptoObj.encargado?.id,
          deptoObj.encargado || null,
          `Encargado Depto (${depLabel} - ${sucLabel})`
        );
      }
    }
  });

  // 2. Encargado de la sucursal del solicitante (buscada en CargoASucursales)
  if (selectedSolicitante.value) {
    const solSucNombre = getEntitySucursalNombre(selectedSolicitante.value);
    const normSolSuc = normalizeText(solSucNombre);
    if (normSolSuc) {
      const matchedSuc = sucursalesCatalog.find(
        (s) => s && normalizeText(s.nombre) === normSolSuc
      );
      if (matchedSuc && (matchedSuc.encargado_id || matchedSuc.encargado?.id)) {
        addAuto(
          matchedSuc.encargado_id || matchedSuc.encargado?.id,
          matchedSuc.encargado || null,
          `Encargado Sucursal Solicitante (${matchedSuc.nombre})`
        );
      }
    }
  }

  return Array.from(map.values());
});

const autoNotificadosIds = computed(() =>
  autoNotificadosList.value.map((n) => Number(n.id)).filter(Boolean)
);

const allNotificadosPreview = computed(() => {
  const map = new Map();
  autoNotificadosList.value.forEach((item) => {
    map.set(item.id, {
      ...item,
      motivos: [...item.motivos],
    });
  });

  const manualIds = Array.isArray(formGasolina.value.notificados_ids)
    ? formGasolina.value.notificados_ids.map(Number).filter(Boolean)
    : [];

  manualIds.forEach((id) => {
    if (map.has(id)) {
      const existing = map.get(id);
      if (!existing.motivos.includes("Adicional")) {
        existing.motivos.push("Adicional");
      }
    } else {
      map.set(id, {
        ...resolveEmpleadoInfo(id),
        motivos: ["Adicional"],
      });
    }
  });

  return Array.from(map.values());
});

const hasNotificados = computed(() => {
  return (
    Array.isArray(formGasolina.value.notificados_ids) &&
    formGasolina.value.notificados_ids.length > 0
  );
});

const validateNotas = (val) => {
  if (hasNotificados.value && (!val || !String(val).trim())) {
    return "Debe ingresar una nota o comentario cuando selecciona empleados a notificar";
  }
  return true;
};

const formatKm = (val) => {
  if (val === null || val === undefined || val === "") return "0 km";
  const num = Number(val);
  if (isNaN(num)) return `${val} km`;
  return `${num.toLocaleString("es-MX")} km`;
};

const filterVehiclesFn = (val, update) => {
  const baseList = props.allowedVehicles || props.catalogs?.vehicles || [];
  if (val === "") {
    update(() => {
      filteredVehicles.value = baseList;
    });
    return;
  }
  update(() => {
    const q = val.toLowerCase();
    filteredVehicles.value = baseList.filter(
      (v) =>
        (v.placas && v.placas.toLowerCase().includes(q)) ||
        (v.serie && v.serie.toLowerCase().includes(q)) ||
        getVehicleNombre(v).toLowerCase().includes(q) ||
        getEntityDepartamentoNombre(v).toLowerCase().includes(q) ||
        getEntitySucursalNombre(v).toLowerCase().includes(q)
    );
  });
};

const filterEmpleadosFn = (val, update) => {
  const baseList = props.catalogs?.empleados || [];
  if (val === "") {
    update(() => {
      filteredEmpleados.value = baseList;
    });
    return;
  }
  update(() => {
    const q = val.toLowerCase();
    filteredEmpleados.value = baseList.filter((e) => {
      const nombre = (
        e.nombreCompleto || `${e.nombre || ""} ${e.apellido_paterno || ""}`
      ).toLowerCase();
      const depto = getEntityDepartamentoNombre(e).toLowerCase();
      const suc = getEntitySucursalNombre(e).toLowerCase();
      return nombre.includes(q) || depto.includes(q) || suc.includes(q);
    });
  });
};

const filterEmpleadosNotificablesFn = (val, update) => {
  const baseList = empleadosConCorreo.value;
  if (val === "") {
    update(() => {
      filteredEmpleadosNotificables.value = baseList;
    });
    return;
  }
  update(() => {
    const q = val.toLowerCase();
    filteredEmpleadosNotificables.value = baseList.filter((e) => {
      const nombre = (
        e.nombreCompleto || `${e.nombre || ""} ${e.apellido_paterno || ""}`
      ).toLowerCase();
      const correo = (e.correo_institucional || "").toLowerCase();
      return nombre.includes(q) || correo.includes(q);
    });
  });
};

const getDeptosForSucursalCargo = (sucursalId) => {
  if (!sucursalId) return [];
  const targetId = Number(sucursalId);
  const sucObj = (props.catalogs?.sucursales_cargo || []).find(
    (s) => s && Number(s.id) === targetId
  );
  if (Array.isArray(sucObj?.deptos) && sucObj.deptos.length > 0) {
    return sucObj.deptos;
  }
  return (props.catalogs?.deptos_cargo || []).filter(
    (d) => d && Number(d.sucursal_cargo_id) === targetId
  );
};

const getCargoSucursalNombre = (cargo) => {
  if (!cargo) return "-";
  if (cargo.sucursal_nombre) return cargo.sucursal_nombre;
  if (cargo.sucursal_cargo?.nombre) return cargo.sucursal_cargo.nombre;
  if (cargo.sucursalCargo?.nombre) return cargo.sucursalCargo.nombre;
  const found = (props.catalogs?.sucursales_cargo || []).find(
    (s) => s && Number(s.id) === Number(cargo.sucursal_id)
  );
  return found?.nombre || `Sucursal #${cargo.sucursal_id}`;
};

const getCargoDeptoNombre = (cargo) => {
  if (!cargo) return "-";
  if (cargo.depto_nombre) return cargo.depto_nombre;
  if (cargo.depto_cargo?.nombre) return cargo.depto_cargo.nombre;
  if (cargo.deptoCargo?.nombre) return cargo.deptoCargo.nombre;
  const deptos = getDeptosForSucursalCargo(cargo.sucursal_id);
  const found =
    deptos.find((d) => d && Number(d.id) === Number(cargo.depto_id)) ||
    (props.catalogs?.deptos_cargo || []).find(
      (d) => d && Number(d.id) === Number(cargo.depto_id)
    );
  return found?.nombre || `Depto #${cargo.depto_id}`;
};

const formatPorcentaje = (val) => {
  const num = Number(val || 0);
  if (isNaN(num)) return "0";
  return Number(num.toFixed(2)).toString();
};

const totalPorcentajeCargos = computed(() => {
  return formGasolina.value.cargos.reduce((acc, item) => {
    const val = Number(item.porcentaje);
    return acc + (isNaN(val) ? 0 : val);
  }, 0);
});

const isTotalPorcentajeValido = computed(() => {
  if (formGasolina.value.cargos.length === 0) return false;
  return Math.abs(totalPorcentajeCargos.value - 100) <= 0.01;
});

const repartirPorcentajesEquitativamente = () => {
  const count = formGasolina.value.cargos.length;
  if (count === 0) return;
  if (count === 1) {
    formGasolina.value.cargos[0].porcentaje = 100;
    cargosError.value = "";
    return;
  }
  const base = Math.floor((100 / count) * 100) / 100;
  let acumulado = 0;
  formGasolina.value.cargos.forEach((cargo, idx) => {
    if (idx === count - 1) {
      cargo.porcentaje = Number((100 - acumulado).toFixed(2));
    } else {
      cargo.porcentaje = base;
      acumulado = Number((acumulado + base).toFixed(2));
    }
  });
  cargosError.value = "";
};

const TODAS_SUCURSALES_VALUE = "__TODAS_LAS_SUCURSALES__";
const TODAS_SUCURSALES_OPTION = {
  id: TODAS_SUCURSALES_VALUE,
  nombre: "Todas las Sucursales",
};

const getSucursalesCargoOptions = () => {
  const list = props.catalogs?.sucursales_cargo || [];
  return [TODAS_SUCURSALES_OPTION, ...list];
};

const isDraftTodasSucursales = computed(
  () => cargoDraft.value.sucursal_id === TODAS_SUCURSALES_VALUE
);

const isAllSucursalesMode = computed(() => {
  const list = formGasolina.value.cargos;
  return (
    Array.isArray(list) &&
    list.length > 0 &&
    list.every((c) => !c.depto_id)
  );
});

const canAddCargo = computed(() => {
  if (isDraftTodasSucursales.value) {
    return (props.catalogs?.sucursales_cargo || []).length > 0;
  }
  return Boolean(cargoDraft.value.sucursal_id) && Boolean(cargoDraft.value.depto_id);
});

const clearAllCargos = () => {
  formGasolina.value.cargos = [];
  if (isDraftTodasSucursales.value) {
    cargoDraft.value.sucursal_id = null;
  }
  cargoDraft.value.depto_id = null;
  cargosError.value = "";
};

const selectAllSucursalesCargos = () => {
  const allSucs = props.catalogs?.sucursales_cargo || [];
  if (allSucs.length === 0) return;

  formGasolina.value.cargos = allSucs.map((s) => ({
    sucursal_id: Number(s.id),
    depto_id: null,
    sucursal_nombre: s.nombre || "",
    depto_nombre: "",
    porcentaje: 0,
  }));
  repartirPorcentajesEquitativamente();
  cargosError.value = "";
};

const onDraftSucursalChange = (newSucId) => {
  cargoDraft.value.depto_id = null;
  if (newSucId === TODAS_SUCURSALES_VALUE) {
    filteredDeptosCargo.value = [];
    selectAllSucursalesCargos();
    return;
  }
  filteredDeptosCargo.value = getDeptosForSucursalCargo(newSucId);
};

const addCargoItem = () => {
  if (isDraftTodasSucursales.value) {
    selectAllSucursalesCargos();
    return;
  }

  const sucId = Number(cargoDraft.value.sucursal_id || 0);
  const deptoId = Number(cargoDraft.value.depto_id || 0);
  if (!sucId || !deptoId) return;

  // Si antes estaba en modo "Todas las Sucursales" (sin depto), limpiar para pasar a cargos específicos
  if (isAllSucursalesMode.value) {
    formGasolina.value.cargos = [];
  }

  const exists = formGasolina.value.cargos.some(
    (c) => Number(c.sucursal_id) === sucId && Number(c.depto_id) === deptoId
  );
  if (exists) {
    $q.notify({
      type: "warning",
      message: "Esa sucursal y departamento ya fueron agregados a los cargos.",
      position: "top",
    });
    return;
  }

  const sucObj = (props.catalogs?.sucursales_cargo || []).find(
    (s) => s && Number(s.id) === sucId
  );
  const deptoObj = getDeptosForSucursalCargo(sucId).find(
    (d) => d && Number(d.id) === deptoId
  );

  formGasolina.value.cargos.push({
    sucursal_id: sucId,
    depto_id: deptoId,
    sucursal_nombre: sucObj?.nombre || "",
    depto_nombre: deptoObj?.nombre || "",
    porcentaje: 100,
  });

  repartirPorcentajesEquitativamente();
  cargoDraft.value.depto_id = null;
  cargosError.value = "";
};

const removeCargoItem = (idx) => {
  formGasolina.value.cargos.splice(idx, 1);
  if (formGasolina.value.cargos.length === 1) {
    formGasolina.value.cargos[0].porcentaje = 100;
  }
  cargosError.value = "";
};

const onCargoPorcentajeInput = () => {
  if (formGasolina.value.cargos.length === 1) {
    formGasolina.value.cargos[0].porcentaje = 100;
  }
  if (cargosError.value) {
    validateCargos();
  }
};

const validateCargos = () => {
  const list = formGasolina.value.cargos;
  if (!Array.isArray(list) || list.length === 0) {
    cargosError.value =
      "Debe agregar al menos una sucursal y departamento con cargo.";
    return false;
  }
  for (let i = 0; i < list.length; i++) {
    const pct = Number(list[i].porcentaje);
    if (isNaN(pct) || pct <= 0 || pct > 100) {
      cargosError.value =
        "Todos los cargos deben tener un porcentaje mayor a 0 y menor o igual a 100.";
      return false;
    }
  }
  if (list.length === 1 && Math.abs(Number(list[0].porcentaje) - 100) > 0.01) {
    list[0].porcentaje = 100;
  }
  if (Math.abs(totalPorcentajeCargos.value - 100) > 0.01) {
    cargosError.value = `La suma de los porcentajes debe ser exactamente 100% (actualmente suma ${formatPorcentaje(
      totalPorcentajeCargos.value
    )}%).`;
    return false;
  }
  cargosError.value = "";
  return true;
};

const filterSucursalesCargoFn = (val, update) => {
  const baseList = getSucursalesCargoOptions();
  if (val === "") {
    update(() => {
      filteredSucursalesCargo.value = baseList;
    });
    return;
  }
  update(() => {
    const q = val.toLowerCase();
    filteredSucursalesCargo.value = baseList.filter(
      (s) => s.nombre && s.nombre.toLowerCase().includes(q)
    );
  });
};

const filterDeptosCargoFn = (val, update) => {
  const baseList = getDeptosForSucursalCargo(cargoDraft.value.sucursal_id);
  if (val === "") {
    update(() => {
      filteredDeptosCargo.value = baseList;
    });
    return;
  }
  update(() => {
    const q = val.toLowerCase();
    filteredDeptosCargo.value = baseList.filter(
      (d) => d.nombre && d.nombre.toLowerCase().includes(q)
    );
  });
};

const initForm = () => {
  if (props.orden && typeof props.orden === "object") {
    const ord = props.orden;
    formGasolina.value = {
      id: ord.id,
      vehicle_id: ord.vehicle_id,
      km_evento:
        ord.km_evento !== undefined && ord.km_evento !== null
          ? Number(ord.km_evento)
          : null,
      lts_solicitados:
        ord.lts_solicitados !== undefined && ord.lts_solicitados !== null
          ? Number(ord.lts_solicitados)
          : null,
      lts_dispersados:
        ord.lts_dispersados !== undefined && ord.lts_dispersados !== null
          ? Number(ord.lts_dispersados)
          : null,
      fecha_requerida: formatToDateInput(
        ord.fecha_requerida || ord.created_at
      ),
      recorrido_url: ord.recorrido_url || "",
      foto_km: null,
      remove_foto_km: false,
      notas: ord.notas || "",
      solicitado_por: ord.solicitado_por || ord.solicitante_id || null,
      cargos: Array.isArray(ord.cargos)
        ? ord.cargos
            .map((c) => {
              const deptoIdRaw =
                c.depto_id || c.depto_cargo?.id || c.deptoCargo?.id || null;
              return {
                sucursal_id: Number(
                  c.sucursal_id ||
                    c.sucursal_cargo?.id ||
                    c.sucursalCargo?.id ||
                    0
                ),
                depto_id: deptoIdRaw ? Number(deptoIdRaw) : null,
                sucursal_nombre:
                  c.sucursal_cargo?.nombre || c.sucursalCargo?.nombre || "",
                depto_nombre:
                  c.depto_cargo?.nombre || c.deptoCargo?.nombre || "",
                porcentaje: Number(c.porcentaje || 0),
              };
            })
            .filter((c) => c.sucursal_id)
        : [],
      estatus_id: ord.estatus_id || null,
      notificados_ids: Array.isArray(ord.notificados)
        ? ord.notificados
            .map((n) => Number(n.notificado_id || n.notificado?.id || n.id))
            .filter(Boolean)
        : [],
    };
    const loadedNotificados = Array.isArray(ord.notificados)
      ? ord.notificados
          .map((n) => Number(n.notificado_id || n.notificado?.id || n.id))
          .filter(Boolean)
      : [];
    const autoIdsSet = new Set(autoNotificadosIds.value);
    formGasolina.value.notificados_ids = loadedNotificados.filter(
      (id) => !autoIdsSet.has(id)
    );
    fotoFile.value = null;
    fotoPreviewUrl.value = ord.foto_km_url || null;
  } else {
    const defaultVehId = props.fixedVehicleId
      ? Number(props.fixedVehicleId)
      : null;

    const defaultSolId =
      props.defaultSolicitanteId || authStore.authUser?.empleado?.id || null;

    formGasolina.value = {
      id: null,
      vehicle_id: defaultVehId,
      km_evento: null,
      lts_solicitados: null,
      lts_dispersados: null,
      fecha_requerida: getDefaultDate(),
      recorrido_url: "",
      foto_km: null,
      remove_foto_km: false,
      notas: "",
      solicitado_por: defaultSolId ? Number(defaultSolId) : null,
      cargos: [],
      estatus_id: null,
      notificados_ids: [],
    };
    fotoFile.value = null;
    fotoPreviewUrl.value = null;
  }

  cargoDraft.value = {
    sucursal_id: isAllSucursalesMode.value ? TODAS_SUCURSALES_VALUE : null,
    depto_id: null,
  };
  cargosError.value = "";
  filteredVehicles.value =
    props.allowedVehicles || props.catalogs?.vehicles || [];
  filteredEmpleados.value = props.catalogs?.empleados || [];
  filteredEmpleadosNotificables.value = empleadosConCorreo.value;
  filteredSucursalesCargo.value = getSucursalesCargoOptions();
  filteredDeptosCargo.value = [];
};

const shouldCheckChecklistForVehicle = (vehId) => {
  if (!vehId) return false;
  // Solo aplica a solicitudes manuales
  if (props.orden?.is_automatica) return false;
  if (props.orden && typeof props.orden === "object") {
    return Number(vehId) !== Number(props.orden.vehicle_id);
  }
  return true;
};

const matchesCurrentQuarter = (c) => {
  if (!c || typeof c !== "object") return false;
  if (c.trimestre_revision !== undefined && c.trimestre_revision !== null) {
    const q = Number(c.trimestre_revision);
    const fechaStr = String(c.fecha_revision || c.created_at || "");
    const y =
      fechaStr.length >= 4
        ? Number(fechaStr.slice(0, 4))
        : Number(c.anio || serverAnioActual.value);
    return (
      q === Number(serverTrimestreActual.value) &&
      y === Number(serverAnioActual.value)
    );
  }
  return Boolean(c.id);
};

const extractHasCurrentQuarterChecklist = (veh) => {
  if (!veh || typeof veh !== "object") return undefined;
  if ("checklist_trimestre_actual" in veh) {
    return Boolean(veh.checklist_trimestre_actual);
  }
  if ("checklistTrimestreActual" in veh) {
    return Boolean(veh.checklistTrimestreActual);
  }
  const arr =
    veh.checklists ||
    veh.checklist ||
    veh.vehicle_checklists ||
    veh.vehicleChecklists;
  if (Array.isArray(arr)) {
    return arr.some((item) => matchesCurrentQuarter(item));
  }
  return undefined;
};

const loadChecklistContext = () => {
  if (checklistContextPromise) return checklistContextPromise;
  checklistContextPromise = (async () => {
    const [formsRes, authRes] = await Promise.allSettled([
      api.get("/api/vehicleChecklist/forms"),
      api.post("/api/vehicles/auth", {}),
    ]);

    if (formsRes.status === "fulfilled") {
      const fData = formsRes.value?.data?.data ?? formsRes.value?.data;
      if (fData && typeof fData === "object") {
        if (fData.fecha_actual) serverFechaActual.value = fData.fecha_actual;
        if (fData.trimestre_actual) {
          serverTrimestreActual.value = Number(fData.trimestre_actual);
        }
        if (fData.anio_actual) {
          serverAnioActual.value = Number(fData.anio_actual);
        }
        if (
          Array.isArray(fData.documentos_checklist) &&
          fData.documentos_checklist.length > 0
        ) {
          documentosCatalog.value = fData.documentos_checklist;
        }
        canViewAllChecklists.value = Boolean(fData.can_view_all);

        if (Array.isArray(fData.vehicles)) {
          fData.vehicles.forEach((v) => {
            const st = extractHasCurrentQuarterChecklist(v);
            if (st !== undefined && v?.id) {
              checklistStatusMap.value.set(Number(v.id), st);
            }
          });
        }
      }
    }

    if (authRes.status === "fulfilled") {
      const aData = authRes.value?.data?.data ?? authRes.value?.data;
      if (aData && typeof aData === "object") {
        if (aData.fecha_actual) serverFechaActual.value = aData.fecha_actual;
        if (aData.trimestre_actual) {
          serverTrimestreActual.value = Number(aData.trimestre_actual);
        }
        if (aData.anio_actual) {
          serverAnioActual.value = Number(aData.anio_actual);
        }
        if (
          Array.isArray(aData.documentos_checklist) &&
          aData.documentos_checklist.length > 0
        ) {
          documentosCatalog.value = aData.documentos_checklist;
        }

        const vList = Array.isArray(aData.data)
          ? aData.data
          : Array.isArray(aData)
          ? aData
          : [];
        authAssignedVehicles.value = vList;

        vList.forEach((v) => {
          if (!v?.id) return;
          const has = Boolean(
            v.checklist_trimestre_actual ||
              v.checklistTrimestreActual ||
              (Array.isArray(v.checklist) && v.checklist.length > 0)
          );
          checklistStatusMap.value.set(Number(v.id), has);
        });
      }
    }
  })();
  return checklistContextPromise;
};

const verifyVehicleChecklist = async (vehId, { triggerUi = true } = {}) => {
  const targetId = Number(vehId);
  if (!targetId || !shouldCheckChecklistForVehicle(targetId)) {
    selectedVehicleChecklistMissing.value = false;
    blockedByChecklist.value = false;
    return true;
  }

  if (localCompletedChecklists.value.has(targetId)) {
    checklistStatusMap.value.set(targetId, true);
    selectedVehicleChecklistMissing.value = false;
    blockedByChecklist.value = false;
    return true;
  }

  const seq = ++latestCheckSeq;
  checkingChecklist.value = true;

  try {
    const immediateVeh = findVehicleById(targetId);
    let hasChecklist = extractHasCurrentQuarterChecklist(immediateVeh);

    if (hasChecklist === undefined) {
      await loadChecklistContext();
      if (seq !== latestCheckSeq) return true;

      if (localCompletedChecklists.value.has(targetId)) {
        hasChecklist = true;
      } else if (checklistStatusMap.value.has(targetId)) {
        hasChecklist = checklistStatusMap.value.get(targetId);
      } else {
        let foundInChecklists = false;
        try {
          const chkRes = await api.post("/api/vehiclesChecklists?page=1", {
            vehicle_id: targetId,
            trimestre_revision: serverTrimestreActual.value,
            anio: serverAnioActual.value,
            per_page: 10,
            page: 1,
          });
          const chkData = chkRes?.data?.data ?? chkRes?.data;
          const list = Array.isArray(chkData?.data)
            ? chkData.data
            : Array.isArray(chkData)
            ? chkData
            : [];
          foundInChecklists = list.some(
            (r) =>
              !r.is_pending_vehicle &&
              Number(r.vehicle_id) === targetId &&
              matchesCurrentQuarter(r)
          );
        } catch {
          // continuar con fallback
        }

        if (foundInChecklists) {
          hasChecklist = true;
        } else if (!canViewAllChecklists.value) {
          try {
            const vRes = await api.get(`/api/vehicle/${targetId}`);
            const vDetail = vRes?.data?.data ?? vRes?.data;
            if (vDetail && typeof vDetail === "object") {
              const detailHas = extractHasCurrentQuarterChecklist(vDetail);
              if (detailHas !== undefined) {
                hasChecklist = detailHas;
              }
            }
          } catch {
            // ignorar
          }
        }

        if (hasChecklist === undefined) {
          hasChecklist = false;
        }
      }
    }

    checklistStatusMap.value.set(targetId, Boolean(hasChecklist));

    if (seq !== latestCheckSeq) return Boolean(hasChecklist);
    if (Number(formGasolina.value.vehicle_id) !== targetId) {
      return Boolean(hasChecklist);
    }

    if (hasChecklist) {
      selectedVehicleChecklistMissing.value = false;
      blockedByChecklist.value = false;
      return true;
    }

    selectedVehicleChecklistMissing.value = true;
    checklistModalVehicle.value = findVehicleById(targetId) || {
      id: targetId,
      placas: "S/P",
    };

    if (canBypassChecklistBlock.value) {
      blockedByChecklist.value = false;
      if (triggerUi && lastWarnedVehicleId.value !== targetId) {
        lastWarnedVehicleId.value = targetId;
        showChecklistWarningModal.value = true;
      }
      return true;
    } else {
      blockedByChecklist.value = true;
      if (triggerUi) {
        showChecklistBlockedModal.value = true;
      }
      return false;
    }
  } finally {
    if (seq === latestCheckSeq) {
      checkingChecklist.value = false;
    }
  }
};

const handleCloseBlockedModal = () => {
  showChecklistBlockedModal.value = false;
  if (props.fixedVehicleId) {
    emit("close-request");
  } else {
    formGasolina.value.vehicle_id = null;
    selectedVehicleChecklistMissing.value = false;
    blockedByChecklist.value = false;
    nextTick(() => {
      myForm.value?.resetValidation();
    });
  }
};

const openChecklistFormFromBlocked = () => {
  const veh =
    checklistModalVehicle.value ||
    selectedVehicle.value ||
    findVehicleById(formGasolina.value.vehicle_id);
  if (!veh) return;
  showChecklistBlockedModal.value = false;
  checklistTargetVehicle.value = veh;
  checklistForm.value = {
    vehicle_id: Number(veh.id),
    notas: "",
    detalles: documentosCatalog.value.map((doc) => ({
      documento: doc,
      existencia: true,
    })),
  };
  showChecklistFormModal.value = true;
};

const handleCancelChecklistForm = () => {
  showChecklistFormModal.value = false;
  if (!canBypassChecklistBlock.value) {
    const vehId = Number(formGasolina.value.vehicle_id || 0);
    if (vehId && !localCompletedChecklists.value.has(vehId)) {
      if (props.fixedVehicleId) {
        emit("close-request");
      } else {
        formGasolina.value.vehicle_id = null;
        selectedVehicleChecklistMissing.value = false;
        blockedByChecklist.value = false;
        nextTick(() => {
          myForm.value?.resetValidation();
        });
      }
    }
  }
};

const submitChecklist = async () => {
  if (!checklistFormRef.value) return;
  const valid = await checklistFormRef.value.validate();
  if (!valid) return;

  submittingChecklist.value = true;
  try {
    const vehId = Number(checklistForm.value.vehicle_id);
    const payload = {
      vehicle_id: vehId,
      notas: checklistForm.value.notas,
      detalles: checklistForm.value.detalles,
    };

    const res = await sendRequest("POST", payload, "/api/vehicleChecklist", "");
    if (res) {
      localCompletedChecklists.value.add(vehId);
      checklistStatusMap.value.set(vehId, true);
      selectedVehicleChecklistMissing.value = false;
      blockedByChecklist.value = false;
      showChecklistFormModal.value = false;
      formGasolina.value.vehicle_id = vehId;

      $q.notify({
        type: "positive",
        message:
          "Checklist del trimestre actual registrado correctamente. Ya puedes continuar con tu solicitud de gasolina.",
        position: "top",
      });

      emit("checklist-completed", vehId);
    }
  } finally {
    submittingChecklist.value = false;
  }
};

watch(
  () => props.orden,
  () => {
    initForm();
  },
  { immediate: true }
);

watch(
  () => props.fixedVehicleId,
  (newFixedId) => {
    if (!props.orden && newFixedId && !formGasolina.value.vehicle_id) {
      formGasolina.value.vehicle_id = Number(newFixedId);
    }
  }
);

watch(
  () => props.allowedVehicles,
  (allowed) => {
    filteredVehicles.value = allowed || props.catalogs?.vehicles || [];
  },
  { deep: true }
);

watch(
  () => props.catalogs,
  (cats) => {
    if (cats) {
      filteredVehicles.value = props.allowedVehicles || cats.vehicles || [];
      filteredEmpleados.value = cats.empleados || [];
      filteredEmpleadosNotificables.value = empleadosConCorreo.value;
      filteredSucursalesCargo.value = getSucursalesCargoOptions();
      filteredDeptosCargo.value = isDraftTodasSucursales.value
        ? []
        : getDeptosForSucursalCargo(cargoDraft.value.sucursal_id);
    }
  },
  { deep: true }
);

watch(
  () => formGasolina.value.vehicle_id,
  (newVehId, oldVehId) => {
    if (Number(newVehId || 0) !== Number(oldVehId || 0)) {
      lastWarnedVehicleId.value = null;
    }
    if (!newVehId) {
      latestCheckSeq++;
      checkingChecklist.value = false;
      selectedVehicleChecklistMissing.value = false;
      blockedByChecklist.value = false;
      return;
    }
    verifyVehicleChecklist(newVehId, { triggerUi: true });
  },
  { immediate: true }
);

onMounted(() => {
  loadChecklistContext();
});

const validate = async () => {
  blockedByChecklist.value = false;
  const vehId = formGasolina.value.vehicle_id;
  if (vehId && shouldCheckChecklistForVehicle(vehId)) {
    const okChecklist = await verifyVehicleChecklist(vehId, {
      triggerUi: true,
    });
    if (!okChecklist && !canBypassChecklistBlock.value) {
      blockedByChecklist.value = true;
      return false;
    }
  }
  if (!myForm.value) return false;
  const formValid = await myForm.value.validate();
  const cargosValid = validateCargos();
  return formValid && cargosValid;
};

const getPayload = () => {
  const cargosPayload = formGasolina.value.cargos.map((c) => ({
    sucursal_id: Number(c.sucursal_id),
    depto_id: c.depto_id ? Number(c.depto_id) : null,
    porcentaje:
      formGasolina.value.cargos.length === 1
        ? 100
        : Number(Number(c.porcentaje).toFixed(2)),
  }));

  const manualNotificadosIds = Array.isArray(formGasolina.value.notificados_ids)
    ? formGasolina.value.notificados_ids.map(Number).filter(Boolean)
    : [];
  const mergedNotificadosIds = Array.from(
    new Set([...autoNotificadosIds.value, ...manualNotificadosIds])
  );

  const base = {
    vehicle_id: formGasolina.value.vehicle_id,
    solicitado_por: formGasolina.value.solicitado_por || null,
    cargos: cargosPayload,
    lts_solicitados:
      formGasolina.value.lts_solicitados !== null &&
      formGasolina.value.lts_solicitados !== ""
        ? Number(formGasolina.value.lts_solicitados)
        : 1,
    km_evento:
      formGasolina.value.km_evento !== null &&
      formGasolina.value.km_evento !== ""
        ? Number(formGasolina.value.km_evento)
        : null,
    fecha_requerida: formGasolina.value.fecha_requerida
      ? String(formGasolina.value.fecha_requerida).slice(0, 10)
      : null,
    recorrido_url: formGasolina.value.recorrido_url?.trim() || null,
    foto_km: formGasolina.value.foto_km || null,
    remove_foto_km: Boolean(formGasolina.value.remove_foto_km),
    notas: formGasolina.value.notas?.trim() || null,
    notificados_ids: mergedNotificadosIds,
    manual_notificados_ids: manualNotificadosIds,
  };

  if (formGasolina.value.id) {
    base.id = formGasolina.value.id;
  }
  if (
    formGasolina.value.lts_dispersados !== null &&
    formGasolina.value.lts_dispersados !== undefined &&
    formGasolina.value.lts_dispersados !== ""
  ) {
    base.lts_dispersados = Number(formGasolina.value.lts_dispersados);
  }
  if (formGasolina.value.estatus_id) {
    base.estatus_id = formGasolina.value.estatus_id;
  }

  return base;
};

defineExpose({
  validate,
  get formGasolina() {
    return getPayload();
  },
  get blockedByChecklist() {
    return blockedByChecklist.value;
  },
  getPayload,
});
</script>

<style scoped>
.border-amber {
  border: 1px solid #ffb300;
}
.border-deep-orange {
  border: 1px solid #ff7043;
}
.border-positive {
  border: 1px solid #21ba45 !important;
}
.border-negative {
  border: 1px solid #c10015 !important;
}
.border-blue {
  border: 1px solid #90caf9 !important;
}
.modal-scroll-contain {
  overscroll-behavior: contain;
}
</style>
