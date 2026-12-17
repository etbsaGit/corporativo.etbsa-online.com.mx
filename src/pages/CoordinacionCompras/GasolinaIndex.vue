<template>
  <!-- Banner informativo cuando se visualiza desde "Gasolina Unidad" / Mi Unidad -->
  <q-card
    v-if="onlyMyUnit"
    flat
    bordered
    class="q-ma-sm bg-blue-1 border-primary"
  >
    <q-card-section class="q-py-sm q-px-md">
      <div v-if="assignedVehicles.length > 0">
        <div
          class="text-subtitle2 text-weight-bold text-primary flex items-center q-mb-xs"
        >
          <q-icon name="directions_car" size="22px" class="q-mr-xs" />
          {{
            assignedVehicles.length === 1
              ? "Mi Unidad Asignada:"
              : `Mis Unidades Asignadas (${assignedVehicles.length}):`
          }}
        </div>

        <div class="row q-col-gutter-sm">
          <div
            v-for="veh in assignedVehicles"
            :key="veh.id"
            class="col-12 col-md-6"
          >
            <div
              class="q-pa-xs q-px-sm bg-white rounded-borders row items-center justify-between shadow-1 cursor-pointer"
              :class="
                Number(filterForm.vehicle_id) === Number(veh.id)
                  ? 'border-primary'
                  : ''
              "
              @click="toggleUnitFilter(veh.id)"
            >
              <div>
                <div class="row items-center q-gutter-x-xs">
                  <q-badge color="primary" class="text-weight-bold q-px-sm">
                    {{ veh.placas || "S/P" }}
                  </q-badge>
                  <span class="text-caption text-weight-medium text-grey-9">
                    {{ getVehicleNombre(veh) }}
                  </span>
                  <q-badge
                    v-if="
                      Number(authStore.authUser?.empleado?.vehicle_id) ===
                      Number(veh.id)
                    "
                    color="amber-9"
                    text-color="white"
                    label="Responsable"
                  />
                </div>
                <div class="text-caption text-grey-7">
                  Serie: <strong>{{ veh.serie || "N/A" }}</strong> &bull;
                  Sucursal:
                  <strong>{{ veh.sucursal?.nombre || "N/A" }}</strong> &bull;
                  Depto:
                  <strong>{{ veh.departamento?.nombre || "N/A" }}</strong>
                </div>
              </div>

              <q-badge color="orange-9" class="q-pa-xs text-caption">
                <q-icon name="speed" class="q-mr-xs" />
                Último KM: {{ formatKm(veh.ultimo_km || 0) }}
              </q-badge>
            </div>
          </div>
        </div>
      </div>

      <div
        v-else-if="!loading"
        class="row items-center text-negative q-gutter-x-sm"
      >
        <q-icon name="warning" size="24px" />
        <span class="text-subtitle2 text-weight-medium">
          Actualmente no tienes ninguna unidad vehicular asignada en el sistema.
        </span>
      </div>
    </q-card-section>
  </q-card>

  <!-- Barra Superior de Filtros -->
  <q-card flat bordered class="q-ma-sm bg-white">
    <q-card-section class="q-pa-sm">
      <div class="row q-col-gutter-sm items-center">
        <!-- Búsqueda General -->
        <div
          :class="
            !onlyMyUnit || assignedVehicles.length > 1
              ? 'col-12 col-md-3'
              : 'col-12 col-md-4'
          "
        >
          <q-input
            outlined
            dense
            clearable
            label="Buscar placa, serie, folio, notas, solicitante..."
            v-model="filterForm.search"
            @update:model-value="onInputChange"
          >
            <template v-slot:prepend>
              <q-icon name="search" />
            </template>
          </q-input>
        </div>

        <!-- Selector de Unidad (Placa) -->
        <div
          v-if="!onlyMyUnit || assignedVehicles.length > 1"
          class="col-12 col-sm-6 col-md-3"
        >
          <q-select
            v-model="filterForm.vehicle_id"
            :options="filteredVehicles"
            label="Unidad (Placa)"
            option-value="id"
            :option-label="
              (v) =>
                v ? `${v.placas || 'S/P'} (${getVehicleNombre(v)})` : ''
            "
            emit-value
            map-options
            use-input
            input-debounce="0"
            @filter="filterVehiclesFn"
            clearable
            outlined
            dense
            options-dense
            @update:model-value="getRows(1)"
          >
            <template v-slot:option="scope">
              <q-item v-bind="scope.itemProps">
                <q-item-section>
                  <q-item-label class="text-weight-medium">
                    {{ scope.opt.placas || "S/P" }}
                    <span class="text-caption text-grey-7 q-ml-xs">
                      ({{ getVehicleNombre(scope.opt) || "Unidad" }})
                    </span>
                  </q-item-label>
                  <q-item-label
                    v-if="
                      getVehicleDeptoNombre(scope.opt) ||
                      scope.opt.sucursal?.nombre
                    "
                    caption
                  >
                    {{
                      [
                        scope.opt.sucursal?.nombre
                          ? `Suc: ${scope.opt.sucursal.nombre}`
                          : null,
                        getVehicleDeptoNombre(scope.opt)
                          ? `Depto: ${getVehicleDeptoNombre(scope.opt)}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" • ")
                    }}
                  </q-item-label>
                </q-item-section>
              </q-item>
            </template>
          </q-select>
        </div>

        <!-- Selector Sucursal -->
        <div class="col-12 col-sm-6 col-md-3">
          <q-select
            v-model="filterForm.suc_cargo_id"
            :options="filteredSucursalesCargo"
            label="Sucursal"
            option-value="id"
            option-label="nombre"
            emit-value
            map-options
            use-input
            input-debounce="0"
            @filter="filterSucursalesCargoFn"
            clearable
            outlined
            dense
            options-dense
            @update:model-value="onFilterSucursalChange"
          />
        </div>

        <!-- Selector Depto Cargo y Acciones -->
        <div class="col-12 col-sm-6 col-md-3">
          <div class="row no-wrap items-center q-gutter-x-xs">
            <q-select
              class="col"
              v-model="filterForm.depto_cargo_id"
              :options="availableFilterDeptosCargo"
              label="Depto Cargo"
              option-value="id"
              :option-label="
                (d) =>
                  d
                    ? filterForm.suc_cargo_id
                      ? d.nombre
                      : d.sucursal?.nombre
                      ? `${d.nombre} (${d.sucursal.nombre})`
                      : d.nombre
                    : ''
              "
              emit-value
              map-options
              clearable
              outlined
              dense
              options-dense
              @update:model-value="getRows(1)"
            />
            <q-btn
              v-if="hasActiveFilters"
              flat
              round
              dense
              color="negative"
              icon="filter_alt_off"
              @click="clearFilters"
            >
              <q-tooltip>Limpiar filtros</q-tooltip>
            </q-btn>
            <q-btn
              v-if="!onlyMyUnit || assignedVehicles.length > 0"
              unelevated
              dense
              color="primary"
              icon="local_gas_station"
              :label="onlyMyUnit ? 'Nueva Solicitud' : 'Nueva Dispersión'"
              class="q-px-sm"
              @click="openCreate"
            >
              <q-tooltip>Registrar nueva solicitud de gasolina</q-tooltip>
            </q-btn>
          </div>
        </div>
      </div>
    </q-card-section>
  </q-card>

  <!-- Tabs: Solicitudes Manuales vs Solicitudes Automáticas -->
  <q-card flat bordered class="q-mx-sm q-mb-xs bg-white">
    <q-tabs
      v-model="activeTab"
      dense
      align="left"
      :active-color="activeTab === 'automaticas' ? 'deep-purple' : 'primary'"
      :indicator-color="
        activeTab === 'automaticas' ? 'deep-purple' : 'primary'
      "
      class="text-grey-7"
      @update:model-value="onTabChange"
    >
      <q-tab
        name="manuales"
        icon="edit_note"
        no-caps
        class="text-weight-bold q-px-md"
      >
        <div class="row items-center no-wrap q-gutter-x-xs">
          <span>Solicitudes Manuales</span>
          <q-badge color="primary" class="text-weight-bolder">
            {{ countManuales }}
          </q-badge>
        </div>
      </q-tab>
      <q-tab
        name="automaticas"
        icon="autorenew"
        no-caps
        class="text-weight-bold q-px-md"
      >
        <div class="row items-center no-wrap q-gutter-x-xs">
          <span>Solicitudes Automáticas</span>
          <q-badge color="deep-purple" class="text-weight-bolder">
            {{ countAutomaticas }}
          </q-badge>
        </div>
      </q-tab>
    </q-tabs>
  </q-card>

  <!-- Tabla Principal de Dispersión de Gasolina -->
  <q-item class="q-pt-none">
    <q-item-section>
      <q-table
        flat
        bordered
        :title="
          onlyMyUnit
            ? 'Dispersión de Gasolina'
            : 'Solicitudes de Dispersión de Gasolina'
        "
        :rows="rows"
        :columns="columns"
        row-key="id"
        dense
        :loading="loading"
        :rows-per-page-options="[0]"
      >
        <!-- Top bar slot -->
        <template v-slot:top>
          <div
            class="row full-width items-center justify-between q-py-xs q-col-gutter-y-xs"
          >
            <div class="row items-center q-gutter-x-sm wrap">
              <q-icon name="local_gas_station" color="primary" size="26px" />
              <span class="text-h6 text-weight-bold text-dark">
                {{
                  onlyMyUnit
                    ? assignedVehicles.length === 1
                      ? `Dispersión de Gasolina (${
                          assignedVehicles[0]?.placas || "S/P"
                        })`
                      : "Dispersión de Gasolina"
                    : "Dispersión de Gasolina"
                }}
              </span>
              <q-badge
                color="primary"
                outline
                :label="`${totalRegistros} solicitud(es)`"
              />

              <q-separator vertical inset class="q-mx-xs gt-xs" />

              <!-- Botón 1: Por Revisar (Azul) con contador -->
              <q-btn
                v-if="activeTab === 'manuales'"
                dense
                no-caps
                :unelevated="isEstatusActive(estatusSolicitadoId)"
                :outline="!isEstatusActive(estatusSolicitadoId)"
                color="primary"
                class="q-px-sm text-weight-bold"
                @click="filterByStatus(estatusSolicitadoId)"
              >
                <span>Por Revisar</span>
                <q-badge
                  :color="
                    isEstatusActive(estatusSolicitadoId) ? 'white' : 'primary'
                  "
                  :text-color="
                    isEstatusActive(estatusSolicitadoId) ? 'primary' : 'white'
                  "
                  class="q-ml-xs text-weight-bolder"
                >
                  {{ countPorRevisar }}
                </q-badge>
                <q-tooltip>
                  {{
                    isEstatusActive(estatusSolicitadoId)
                      ? "Filtro activo: clic para mostrar todas"
                      : "Filtrar por solicitudes Por Revisar (Solicitado)"
                  }}
                </q-tooltip>
              </q-btn>

              <!-- Botón 2: Por dispersar (Azul) con contador -->
              <q-btn
                dense
                no-caps
                :unelevated="isEstatusActive(estatusPorDispersarId)"
                :outline="!isEstatusActive(estatusPorDispersarId)"
                color="primary"
                class="q-px-sm text-weight-bold"
                @click="filterByStatus(estatusPorDispersarId)"
              >
                <span>Por dispersar</span>
                <q-badge
                  :color="
                    isEstatusActive(estatusPorDispersarId) ? 'white' : 'primary'
                  "
                  :text-color="
                    isEstatusActive(estatusPorDispersarId) ? 'primary' : 'white'
                  "
                  class="q-ml-xs text-weight-bolder"
                >
                  {{ countPorDispersar }}
                </q-badge>
                <q-tooltip>
                  {{
                    isEstatusActive(estatusPorDispersarId)
                      ? "Filtro activo: clic para mostrar todas"
                      : "Filtrar por solicitudes Por dispersar"
                  }}
                </q-tooltip>
              </q-btn>

              <!-- Botón 3: Dispersadas (Verde) -->
              <q-btn
                dense
                no-caps
                :unelevated="isEstatusActive(estatusDispersadoId)"
                :outline="!isEstatusActive(estatusDispersadoId)"
                color="positive"
                class="q-px-sm text-weight-bold"
                @click="filterByStatus(estatusDispersadoId)"
              >
                <span>Dispersadas</span>
                <q-tooltip>
                  {{
                    isEstatusActive(estatusDispersadoId)
                      ? "Filtro activo: clic para mostrar todas"
                      : "Filtrar por solicitudes Dispersadas"
                  }}
                </q-tooltip>
              </q-btn>

              <!-- Botón 4: No Autorizadas (Rojo) -->
              <q-btn
                v-if="activeTab === 'manuales'"
                dense
                no-caps
                :unelevated="isEstatusActive(estatusNoAutorizadoId)"
                :outline="!isEstatusActive(estatusNoAutorizadoId)"
                color="negative"
                class="q-px-sm text-weight-bold"
                @click="filterByStatus(estatusNoAutorizadoId)"
              >
                <span>No Autorizadas</span>
                <q-tooltip>
                  {{
                    isEstatusActive(estatusNoAutorizadoId)
                      ? "Filtro activo: clic para mostrar todas"
                      : "Filtrar por solicitudes No Autorizadas"
                  }}
                </q-tooltip>
              </q-btn>

              <!-- Botón Quitar Filtro de Estatus -->
              <q-btn
                v-if="filterForm.estatus_id"
                flat
                dense
                round
                size="sm"
                color="grey-7"
                icon="close"
                @click="clearStatusFilter"
              >
                <q-tooltip>Quitar filtro de estatus (mostrar todas)</q-tooltip>
              </q-btn>
            </div>

            <div class="row items-center q-gutter-x-sm">
              <q-btn
                v-if="canExportExcel"
                outline
                dense
                no-caps
                color="positive"
                icon="table_view"
                label="Descargar Reporte Excel"
                @click="openExportModal"
                class="q-px-sm"
              >
                <q-tooltip>
                  Descargar reporte en Excel de dispersiones y rutas por semana o rango de fechas
                </q-tooltip>
              </q-btn>

              <q-btn
                v-if="!onlyMyUnit && activeTab === 'automaticas'"
                outline
                dense
                no-caps
                color="deep-purple"
                icon="autorenew"
                label="Dispersión automática"
                @click="showAutomaticaModal = true"
                class="q-px-sm"
              >
                <q-tooltip>
                  Configurar unidades y litros para dispersión automática cada lunes 8:00 AM
                </q-tooltip>
              </q-btn>

              <q-btn
                v-if="canAuthorizeGasolina && countPorRevisar > 0"
                outline
                dense
                no-caps
                color="positive"
                icon="done_all"
                :label="`Seleccionar Solicitadas (${selectableRowsOnPage.length})`"
                @click="selectPendingOnPage"
                class="q-px-sm"
              >
                <q-tooltip>
                  Seleccionar únicamente las solicitudes en estatus Solicitado
                  mostradas en la página actual
                </q-tooltip>
              </q-btn>

              <q-btn
                flat
                dense
                no-caps
                color="primary"
                :icon="allExpanded ? 'unfold_less' : 'unfold_more'"
                :label="
                  allExpanded
                    ? 'Contraer detalles'
                    : 'Desplegar todos los detalles'
                "
                @click="toggleExpandAll"
              />
            </div>
          </div>

          <!-- Barra flotante de Selección Masiva (Dispersión de Golpe - Por dispersar) -->
          <div
            v-if="selectedDispersarRows.length > 0 && canDispersarGasolina"
            class="row full-width items-center justify-between q-pa-sm q-mt-xs rounded-borders shadow-1"
            :class="
              activeTab === 'automaticas' ? 'bg-deep-purple-1' : 'bg-teal-1'
            "
            :style="
              activeTab === 'automaticas'
                ? 'border: 1px solid #673ab7'
                : 'border: 1px solid #009688'
            "
          >
            <div class="row items-center q-gutter-x-sm">
              <q-icon
                name="local_gas_station"
                :color="activeTab === 'automaticas' ? 'deep-purple' : 'teal'"
                size="24px"
              />
              <span
                class="text-subtitle2 text-weight-bold"
                :class="
                  activeTab === 'automaticas'
                    ? 'text-deep-purple-10'
                    : 'text-teal-10'
                "
              >
                {{ selectedDispersarRows.length }} solicitud(es)
                {{
                  activeTab === "automaticas" ? "automática(s)" : "manual(es)"
                }}
                Por dispersar seleccionada(s)
              </span>
              <q-badge
                :color="activeTab === 'automaticas' ? 'deep-purple' : 'teal'"
                class="text-weight-bold q-px-sm"
              >
                Total: {{ totalLtsSelectedDispersar }} Lts a dispersar
              </q-badge>
            </div>

            <div class="row items-center q-gutter-x-xs">
              <q-btn
                dense
                flat
                color="grey-8"
                icon="clear"
                label="Limpiar selección"
                no-caps
                @click="clearDispersarSelection"
              />
              <q-btn
                unelevated
                :color="activeTab === 'automaticas' ? 'deep-purple' : 'teal'"
                icon="done_all"
                :label="`Dispersar de golpe (${selectedDispersarRows.length})`"
                no-caps
                class="text-weight-bold q-px-md"
                @click="openBulkDispersarModal"
              />
            </div>
          </div>

          <!-- Barra flotante de Selección Masiva -->
          <div
            v-if="selectedRows.length > 0 && canAuthorizeGasolina"
            class="row full-width items-center justify-between q-pa-sm q-mt-xs bg-green-1 border-positive rounded-borders shadow-1"
          >
            <div class="row items-center q-gutter-x-sm">
              <q-icon name="check_circle" color="positive" size="24px" />
              <span class="text-subtitle2 text-weight-bold text-positive">
                {{ selectedRows.length }} solicitud(es) en estatus Solicitado
                seleccionada(s)
              </span>
              <q-badge color="positive" class="text-weight-bold q-px-sm">
                Total: {{ totalLtsSelected }} Lts a autorizar
              </q-badge>
            </div>

            <div class="row items-center q-gutter-x-xs">
              <q-btn
                dense
                flat
                color="grey-8"
                icon="clear"
                label="Limpiar selección"
                no-caps
                @click="clearSelection"
              />
              <q-btn
                unelevated
                color="positive"
                icon="verified"
                :label="`Autorizar de golpe (${selectedRows.length})`"
                no-caps
                class="text-weight-bold q-px-md"
                @click="openBulkAuthModal"
              />
            </div>
          </div>
        </template>

        <!-- Cabecera de la tabla -->
        <template v-slot:header="props">
          <q-tr :props="props" class="bg-grey-2">
            <!-- Checkbox Cabecera para selección masiva -->
            <q-th auto-width class="text-center" v-if="showCheckboxColumn">
              <q-checkbox
                v-if="headerCheckboxMode === 'dispersar'"
                dense
                :color="activeTab === 'automaticas' ? 'deep-purple' : 'teal'"
                :model-value="allDispersarSelectedOnPage"
                :indeterminate="someDispersarSelectedOnPage"
                :disable="selectableDispersarRowsOnPage.length === 0"
                @update:model-value="toggleSelectAllDispersarOnPage"
              >
                <q-tooltip>
                  {{
                    allDispersarSelectedOnPage
                      ? "Deseleccionar todas las solicitudes Por dispersar en esta página"
                      : `Seleccionar todas las solicitudes ${
                          activeTab === "automaticas"
                            ? "automáticas"
                            : "manuales"
                        } Por dispersar de esta página`
                  }}
                </q-tooltip>
              </q-checkbox>
              <q-checkbox
                v-else
                dense
                v-model="allSelectedOnPage"
                :indeterminate="someSelectedOnPage"
                :disable="selectableRowsOnPage.length === 0"
                @update:model-value="toggleSelectAllOnPage"
              >
                <q-tooltip>
                  {{
                    allSelectedOnPage
                      ? "Deseleccionar todas en esta página"
                      : "Seleccionar todas las solicitudes en estatus Solicitado de esta página"
                  }}
                </q-tooltip>
              </q-checkbox>
            </q-th>
            <q-th auto-width class="text-center">Detalles</q-th>
            <q-th auto-width class="text-left">Acciones</q-th>
            <q-th
              v-for="col in props.cols"
              :key="col.name"
              :props="props"
              class="text-weight-bold"
            >
              {{ col.label }}
            </q-th>
          </q-tr>
        </template>

        <!-- Filas de datos -->
        <template v-slot:body="props">
          <q-tr
            :props="props"
            :class="[
              isExpanded(props.row.id)
                ? 'bg-amber-1'
                : isRowSelected(props.row.id)
                ? 'bg-green-1'
                : isRowDispersarSelected(props.row.id)
                ? 'bg-teal-1'
                : props.row.is_automatica
                ? 'bg-deep-purple-1'
                : '',
            ]"
          >
            <!-- Checkbox de Selección Masiva (Solicitado para autorizar / Por dispersar manual para dispersar) -->
            <q-td auto-width class="text-center" v-if="showCheckboxColumn">
              <q-checkbox
                v-if="canAuthorizeGasolina && isRowSolicitado(props.row)"
                dense
                :disable="selectedDispersarRows.length > 0"
                :model-value="isRowSelected(props.row.id)"
                @update:model-value="
                  (val) => toggleRowSelection(props.row, val)
                "
              >
                <q-tooltip>
                  {{
                    selectedDispersarRows.length > 0
                      ? "Limpia la selección de solicitudes Por dispersar para seleccionar solicitudes en estatus Solicitado"
                      : `Seleccionar solicitud en estatus Solicitado (#${props.row.id})`
                  }}
                </q-tooltip>
              </q-checkbox>
              <q-checkbox
                v-else-if="canSelectDispersarRow(props.row)"
                dense
                :color="activeTab === 'automaticas' ? 'deep-purple' : 'teal'"
                :disable="selectedRows.length > 0"
                :model-value="isRowDispersarSelected(props.row.id)"
                @update:model-value="
                  (val) => toggleDispersarRowSelection(props.row, val)
                "
              >
                <q-tooltip>
                  {{
                    selectedRows.length > 0
                      ? "Limpia la selección de solicitudes Solicitado para seleccionar solicitudes Por dispersar"
                      : `Seleccionar solicitud ${
                          props.row.is_automatica ? "automática" : "manual"
                        } Por dispersar (#${props.row.id})`
                  }}
                </q-tooltip>
              </q-checkbox>
              <q-icon v-else name="remove" color="grey-4" size="16px">
                <q-tooltip>
                  No disponible para selección masiva (Estatus actual:
                  {{ getOrdenEstatus(props.row)?.nombre || "N/A" }})
                </q-tooltip>
              </q-icon>
            </q-td>

            <!-- Botón Desplegar Detalles -->
            <q-td auto-width class="text-center">
              <q-btn
                size="sm"
                color="primary"
                round
                dense
                :flat="!isExpanded(props.row.id)"
                :unelevated="isExpanded(props.row.id)"
                :icon="
                  isExpanded(props.row.id)
                    ? 'keyboard_arrow_up'
                    : 'keyboard_arrow_down'
                "
                @click="toggleRowExpand(props.row.id)"
              >
                <q-tooltip>
                  {{
                    isExpanded(props.row.id)
                      ? "Ocultar detalles y bitácora"
                      : "Ver detalles y bitácora"
                  }}
                </q-tooltip>
              </q-btn>
            </q-td>

            <!-- Acciones -->
            <q-td auto-width>
              <q-btn
                dense
                flat
                color="teal"
                icon="visibility"
                @click="openShow(props.row)"
              >
                <q-tooltip>Ver detalle y autorización</q-tooltip>
              </q-btn>
              <q-btn
                dense
                flat
                color="blue"
                icon="edit_square"
                @click="openEdit(props.row)"
                :disable="!canEdit(props.row)"
              >
                <q-tooltip>Editar solicitud</q-tooltip>
              </q-btn>
              <!-- marcar como dispersada -->
              <q-btn
                v-if="canMarcarDispersada(props.row)"
                dense
                flat
                color="deep-orange"
                icon="local_gas_station"
                @click="marcarDispersada(props.row)"
              >
                <q-tooltip>Marcar como dispersada</q-tooltip>
              </q-btn>
            </q-td>

            <!-- Folio -->
            <q-td key="folio" :props="props">
              <div class="row items-center no-wrap q-gutter-x-xs">
                <span class="text-weight-bold text-dark">
                  #{{ props.row.id }}
                </span>
                <q-badge
                  v-if="props.row.is_automatica"
                  color="deep-purple"
                  class="text-weight-bold q-px-xs"
                >
                  <q-icon name="autorenew" size="12px" class="q-mr-xs" />
                  Automática
                </q-badge>
              </div>
            </q-td>

            <!-- Fecha -->
            <q-td key="fecha" :props="props" class="text-weight-bold">
              {{ formatFecha(props.row.created_at) }}
            </q-td>

            <!-- Fecha Requerida -->
            <q-td key="fecha_requerida" :props="props">
              <div v-if="props.row.fecha_requerida" class="column q-gutter-y-xs">
                <div
                  class="text-weight-bold row items-center no-wrap q-gutter-x-xs"
                  :class="getFechaRequeridaMeta(props.row)?.textColor || 'text-dark'"
                >
                  <q-icon
                    :name="getFechaRequeridaMeta(props.row)?.icon || 'event_available'"
                    size="15px"
                  />
                  <span>{{ formatFecha(props.row.fecha_requerida) }}</span>
                </div>
                <div v-if="getFechaRequeridaMeta(props.row)">
                  <q-badge
                    :color="getFechaRequeridaMeta(props.row).color"
                    :text-color="getFechaRequeridaMeta(props.row).badgeTextColor || 'white'"
                    class="text-weight-bold q-px-xs"
                  >
                    <q-icon
                      :name="getFechaRequeridaMeta(props.row).badgeIcon"
                      size="12px"
                      class="q-mr-xs"
                    />
                    {{ getFechaRequeridaMeta(props.row).label }}
                    <q-tooltip>
                      {{ getFechaRequeridaMeta(props.row).tooltip }}
                    </q-tooltip>
                  </q-badge>
                </div>
              </div>
              <span v-else class="text-caption text-grey-5">-</span>
            </q-td>

            <!-- Estatus de la Solicitud -->
            <q-td key="estatus" :props="props" class="text-center">
              <q-badge
                v-if="getOrdenEstatus(props.row)"
                :style="
                  getOrdenEstatus(props.row)?.color
                    ? { backgroundColor: getOrdenEstatus(props.row).color }
                    : null
                "
                :color="!getOrdenEstatus(props.row)?.color ? 'primary' : null"
                class="q-px-sm q-py-xs text-weight-bold"
              >
                {{ getOrdenEstatus(props.row)?.nombre }}
              </q-badge>
              <span v-else class="text-caption text-grey-5">-</span>
            </q-td>

            <!-- Cargo (Sucursal / Depto / Solicitante) -->
            <q-td key="cargo" :props="props">
              <div
                v-if="
                  Array.isArray(props.row.cargos) &&
                  props.row.cargos.length > 0
                "
                class="column q-gutter-y-xs"
              >
                <div
                  v-for="(cargo, cIdx) in props.row.cargos"
                  :key="cargo.id || cIdx"
                  class="text-caption text-weight-medium row items-center no-wrap q-gutter-x-xs"
                >
                  <span>
                    {{
                      cargo.sucursal_cargo?.nombre ||
                      cargo.sucursalCargo?.nombre ||
                      "-"
                    }}
                    <span
                      v-if="
                        cargo.depto_cargo?.nombre || cargo.deptoCargo?.nombre
                      "
                      class="text-grey-6"
                    >
                      /
                      {{
                        cargo.depto_cargo?.nombre || cargo.deptoCargo?.nombre
                      }}
                    </span>
                  </span>
                  <q-badge
                    color="blue-grey-2"
                    text-color="blue-grey-10"
                    class="text-weight-bold"
                  >
                    {{ formatPorcentaje(cargo.porcentaje) }}%
                  </q-badge>
                </div>
              </div>
              <div v-else class="text-caption text-weight-medium text-grey-6">
                -
              </div>
              <div class="text-caption text-grey-8 q-mt-xs">
                {{ props.row.solicitante?.nombreCompleto || "-" }}
              </div>
            </q-td>

            <!-- Unidad / Placas -->
            <q-td key="unidad" :props="props">
              <div class="row items-center no-wrap q-gutter-x-xs">
                <q-badge color="primary" class="text-weight-bold q-px-sm py-xs">
                  {{ props.row.vehicle?.placas || "S/P" }}
                </q-badge>
                <span class="text-caption text-grey-8">
                  {{ getVehicleNombre(props.row.vehicle) }}
                </span>
              </div>
              <div
                v-if="props.row.vehicle?.serie"
                class="text-caption text-grey-6 font-mono"
              >
                {{ props.row.vehicle.serie }}
              </div>
              <div
                v-if="getVehicleDeptoNombre(props.row.vehicle)"
                class="text-caption text-grey-7 flex items-center"
              >
                <q-icon name="apartment" size="12px" class="q-mr-xs" />
                {{ getVehicleDeptoNombre(props.row.vehicle) }}
              </div>
            </q-td>

            <!-- Litros Solicitados -->
            <q-td key="lts_solicitados" :props="props" class="text-center">
              <q-badge
                color="amber-10"
                text-color="white"
                class="q-px-sm q-py-xs text-weight-bold"
              >
                <q-icon name="local_gas_station" size="14px" class="q-mr-xs" />
                {{ props.row.lts_solicitados ?? 0 }} L
              </q-badge>
            </q-td>

            <!-- Litros Dispersados / Autorizados -->
            <q-td key="lts_dispersados" :props="props" class="text-center">
              <q-badge
                v-if="
                  props.row.lts_dispersados !== null &&
                  props.row.lts_dispersados !== undefined
                "
                color="positive"
                text-color="white"
                class="q-px-sm q-py-xs text-weight-bold"
              >
                <q-icon name="check_circle" size="14px" class="q-mr-xs" />
                {{ props.row.lts_dispersados }} L
              </q-badge>
              <span v-else class="text-caption text-grey-5">Pendiente</span>
            </q-td>

            <!-- KM Carga / Evento -->
            <q-td key="km" :props="props" class="text-right">
              <div class="row items-center justify-end no-wrap q-gutter-x-xs">
                <span
                  v-if="props.row.km_evento"
                  class="text-weight-bold text-orange-10"
                >
                  {{ formatKm(props.row.km_evento) }}
                </span>
                <span v-else class="text-caption text-grey-5">No reg.</span>
                <q-btn
                  v-if="props.row.foto_km_url"
                  flat
                  round
                  dense
                  size="sm"
                  color="amber-10"
                  icon="photo_camera"
                  @click="openFotoKmPreview(props.row)"
                >
                  <q-tooltip>
                    Ver foto del kilometraje real ({{
                      formatKm(props.row.km_evento)
                    }})
                  </q-tooltip>
                </q-btn>
              </div>
            </q-td>

            <!-- Recorrido Google Maps -->
            <q-td key="recorrido" :props="props" class="text-center">
              <q-btn
                v-if="props.row.recorrido_url"
                dense
                outline
                no-caps
                size="sm"
                color="primary"
                icon="route"
                label="Ver ruta"
                type="a"
                :href="props.row.recorrido_url"
                target="_blank"
                class="q-px-sm"
              >
                <q-tooltip>Abrir recorrido en Google Maps</q-tooltip>
              </q-btn>
              <span v-else class="text-caption text-grey-5">-</span>
            </q-td>
          </q-tr>

          <!-- Fila Desplegable: Detalles de Dispersión y Bitácora -->
          <q-tr
            v-show="isExpanded(props.row.id)"
            :props="props"
            class="bg-grey-1"
          >
            <q-td colspan="100%" class="q-pa-sm">
              <div class="q-mx-md q-gutter-y-sm">
                <!-- Desplegable 1: Información de la Dispersión -->
                <q-card flat bordered class="bg-white">
                  <q-expansion-item
                    default-opened
                    header-class="bg-amber-1 text-grey-9"
                    expand-icon-class="text-primary"
                  >
                    <template v-slot:header>
                      <q-item-section avatar>
                        <q-icon
                          name="local_gas_station"
                          color="amber-9"
                          size="22px"
                        />
                      </q-item-section>
                      <q-item-section>
                        <div
                          class="text-caption text-weight-bold text-grey-9 flex items-center"
                        >
                          Dispersión de Combustible - Solicitud #{{
                            props.row.id
                          }}
                          (Placa: {{ props.row.vehicle?.placas || "S/P" }})
                          <q-badge
                            v-if="props.row.is_automatica"
                            color="deep-purple"
                            class="q-ml-sm"
                          >
                            AUTOMÁTICA
                          </q-badge>
                        </div>
                      </q-item-section>
                      <q-item-section side>
                        <div class="text-caption text-grey-8">
                          Solicitados:
                          <strong class="text-amber-10"
                            >{{ props.row.lts_solicitados ?? 0 }} L</strong
                          >
                          &bull; Autorizados/Dispersados:
                          <strong class="text-positive">
                            {{
                              props.row.lts_dispersados !== null &&
                              props.row.lts_dispersados !== undefined
                                ? `${props.row.lts_dispersados} L`
                                : "Pendiente"
                            }}
                          </strong>
                        </div>
                      </q-item-section>
                    </template>

                    <q-separator />
                    <q-markup-table flat dense separator="horizontal">
                      <thead>
                        <tr class="bg-grey-2 text-grey-8">
                          <th class="text-left">Concepto</th>
                          <th class="text-left">Fecha Requerida</th>
                          <th class="text-center">Recorrido (Maps)</th>
                          <th class="text-left">Notas / Observaciones</th>
                          <th class="text-right">Kilometraje (KM)</th>
                          <th class="text-center">Foto KM</th>
                          <th class="text-center">Litros Solicitados</th>
                          <th class="text-center">Litros Dispersados</th>
                          <th class="text-left">Registrado Por</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td class="text-weight-bold text-primary">
                            Dispersión de gasolina
                          </td>
                          <td class="text-weight-bold text-primary">
                            <div
                              v-if="props.row.fecha_requerida"
                              class="row items-center q-gutter-x-xs"
                            >
                              <span>{{
                                formatFecha(props.row.fecha_requerida)
                              }}</span>
                              <q-badge
                                v-if="getFechaRequeridaMeta(props.row)"
                                :color="getFechaRequeridaMeta(props.row).color"
                                :text-color="
                                  getFechaRequeridaMeta(props.row)
                                    .badgeTextColor || 'white'
                                "
                                class="text-weight-bold q-px-xs"
                              >
                                <q-icon
                                  :name="
                                    getFechaRequeridaMeta(props.row).badgeIcon
                                  "
                                  size="12px"
                                  class="q-mr-xs"
                                />
                                {{ getFechaRequeridaMeta(props.row).label }}
                              </q-badge>
                            </div>
                            <span v-else>-</span>
                          </td>
                          <td class="text-center">
                            <q-btn
                              v-if="props.row.recorrido_url"
                              dense
                              outline
                              no-caps
                              size="sm"
                              color="primary"
                              icon="map"
                              label="Abrir en Maps"
                              type="a"
                              :href="props.row.recorrido_url"
                              target="_blank"
                              class="q-px-sm"
                            />
                            <span v-else class="text-caption text-grey-5"
                              >-</span
                            >
                          </td>
                          <td style="max-width: 360px; white-space: normal">
                            {{ props.row.notas || "-" }}
                          </td>
                          <td class="text-right text-weight-medium">
                            {{
                              props.row.km_evento
                                ? formatKm(props.row.km_evento)
                                : "No reg."
                            }}
                          </td>
                          <td class="text-center">
                            <q-btn
                              v-if="props.row.foto_km_url"
                              dense
                              outline
                              no-caps
                              size="sm"
                              color="amber-10"
                              icon="photo_camera"
                              label="Ver foto KM"
                              class="q-px-sm"
                              @click="openFotoKmPreview(props.row)"
                            />
                            <span v-else class="text-caption text-grey-5"
                              >-</span
                            >
                          </td>
                          <td class="text-center font-mono text-weight-bold">
                            {{ props.row.lts_solicitados ?? 0 }} L
                          </td>
                          <td
                            class="text-center font-mono text-weight-bold text-positive"
                          >
                            {{
                              props.row.lts_dispersados !== null &&
                              props.row.lts_dispersados !== undefined
                                ? `${props.row.lts_dispersados} L`
                                : "Pendiente"
                            }}
                          </td>
                          <td>
                            {{
                              props.row.registrador?.empleado?.nombreCompleto ||
                              props.row.registrador?.name ||
                              "-"
                            }}
                          </td>
                        </tr>
                      </tbody>
                    </q-markup-table>
                  </q-expansion-item>
                </q-card>

                <!-- Desplegable 2: Bitácora de Acciones y Movimientos -->
                <q-card flat bordered class="bg-white">
                  <q-expansion-item
                    header-class="bg-blue-grey-1 text-blue-grey-9"
                    expand-icon-class="text-blue-grey-9"
                  >
                    <template v-slot:header>
                      <q-item-section avatar>
                        <q-icon name="history" color="blue-8" size="20px" />
                      </q-item-section>
                      <q-item-section>
                        <div
                          class="text-caption text-weight-bold text-blue-grey-9 flex items-center"
                        >
                          Bitácora de Movimientos
                          <q-badge color="blue-8" class="q-ml-sm">
                            {{ getBitacora(props.row).length }}
                          </q-badge>
                        </div>
                      </q-item-section>
                      <q-item-section side>
                        <div
                          v-if="getBitacora(props.row).length > 0"
                          class="text-caption text-grey-7"
                        >
                          Último estatus:
                          <span class="text-weight-bold">{{
                            getBitacora(props.row)[0]?.estatus?.nombre ||
                            "Registrado"
                          }}</span>
                        </div>
                      </q-item-section>
                    </template>

                    <q-separator />

                    <div
                      v-if="getBitacora(props.row).length === 0"
                      class="q-pa-sm text-center text-caption text-grey-6"
                    >
                      No hay registros de bitácora para esta solicitud de
                      gasolina.
                    </div>
                    <q-markup-table v-else flat dense separator="horizontal">
                      <thead>
                        <tr class="bg-grey-2 text-grey-8">
                          <th class="text-left" style="width: 175px">
                            Fecha y Hora
                          </th>
                          <th class="text-left" style="width: 140px">
                            Estatus
                          </th>
                          <th class="text-left" style="width: 250px">
                            Usuario / Empleado
                          </th>
                          <th class="text-left">Comentarios</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-for="b in getBitacora(props.row)" :key="b.id">
                          <td class="text-caption font-mono">
                            <q-icon
                              name="schedule"
                              size="14px"
                              class="q-mr-xs text-grey-7"
                            />
                            {{ formatFechaHora(b.created_at) }}
                          </td>
                          <td>
                            <q-badge
                              :style="
                                b.estatus?.color
                                  ? { backgroundColor: b.estatus.color }
                                  : null
                              "
                              :color="!b.estatus?.color ? 'primary' : null"
                              class="q-px-sm"
                            >
                              {{ b.estatus?.nombre || "Sin estatus" }}
                            </q-badge>
                          </td>
                          <td>
                            <div
                              class="text-weight-medium text-dark flex items-center"
                            >
                              <q-icon
                                :name="b.user?.empleado ? 'badge' : 'person'"
                                size="16px"
                                class="q-mr-xs text-grey-7"
                              />
                              <span>{{ getUsuarioNombre(b) }}</span>
                            </div>
                            <div
                              v-if="b.user?.empleado && b.user?.name"
                              class="text-caption text-grey-6 q-ml-md"
                            >
                              Usuario: {{ b.user.name }}
                            </div>
                          </td>
                          <td style="white-space: normal">
                            {{ b.comentarios || b.notas || "-" }}
                          </td>
                        </tr>
                      </tbody>
                    </q-markup-table>
                  </q-expansion-item>
                </q-card>
              </div>
            </q-td>
          </q-tr>
        </template>

        <!-- Bottom Pagination slot -->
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
            />
          </td>
          <q-space />
        </template>
      </q-table>
    </q-item-section>
  </q-item>

  <!-- Modal: Registrar Nueva Solicitud de Gasolina -->
  <q-dialog v-model="showAdd" persistent>
    <q-card style="width: 960px; max-width: 96vw">
      <q-item class="bg-primary text-white">
        <q-item-section avatar>
          <q-icon name="local_gas_station" size="md" />
        </q-item-section>
        <q-item-section>
          <q-item-label class="text-h6">
            Registrar Solicitud de Dispersión de Gasolina
          </q-item-label>
        </q-item-section>
        <q-item-section side>
          <div class="row q-gutter-x-sm">
            <q-btn flat label="Cancelar" color="white" v-close-popup />
            <q-btn
              unelevated
              :label="onlyMyUnit ? 'Enviar Solicitud' : 'Guardar Solicitud'"
              color="positive"
              icon="save"
              :loading="saving"
              @click="postRow"
            />
          </div>
        </q-item-section>
      </q-item>
      <q-separator />
      <q-card-section class="scroll" style="max-height: 80vh">
        <gasolina-form
          v-if="showAdd"
          ref="add"
          :catalogs="catalogs"
          :fixed-vehicle-id="
            onlyMyUnit && assignedVehicles.length === 1
              ? assignedVehicles[0]?.id
              : null
          "
          :allowed-vehicles="onlyMyUnit ? assignedVehicles : null"
          :default-solicitante-id="
            onlyMyUnit ? authStore.authUser?.empleado?.id : null
          "
          @close-request="showAdd = false"
          @checklist-completed="getForms"
        />
      </q-card-section>
    </q-card>
  </q-dialog>

  <!-- Modal: Editar Solicitud de Gasolina -->
  <q-dialog v-model="showEdit" persistent>
    <q-card style="width: 960px; max-width: 96vw">
      <q-item class="bg-primary text-white">
        <q-item-section avatar>
          <q-icon name="edit_square" size="md" />
        </q-item-section>
        <q-item-section>
          <q-item-label class="text-h6">
            Editar Solicitud de Gasolina #{{ selectedRow?.id }}
          </q-item-label>
        </q-item-section>
        <q-item-section side>
          <div class="row q-gutter-x-sm">
            <q-btn flat label="Cancelar" color="white" v-close-popup />
            <q-btn
              unelevated
              label="Actualizar"
              color="positive"
              icon="save"
              :loading="saving"
              @click="putRow"
            />
          </div>
        </q-item-section>
      </q-item>
      <q-separator />
      <q-card-section class="scroll" style="max-height: 80vh">
        <gasolina-form
          v-if="showEdit"
          ref="edit"
          :orden="selectedRow"
          :catalogs="catalogs"
          :fixed-vehicle-id="
            onlyMyUnit && assignedVehicles.length === 1
              ? assignedVehicles[0]?.id
              : null
          "
          :allowed-vehicles="onlyMyUnit ? assignedVehicles : null"
          :default-solicitante-id="
            onlyMyUnit ? authStore.authUser?.empleado?.id : null
          "
          @close-request="showEdit = false"
        />
      </q-card-section>
    </q-card>
  </q-dialog>

  <!-- Modal: Ver Detalle y Autorización de Solicitud de Gasolina -->
  <q-dialog v-model="showShow">
    <q-card
      style="width: 1200px; max-width: 96vw; max-height: 92vh"
      class="scroll"
    >
      <service-card
        :service="selectedRow"
        :auth-endpoint="'/api/gasolina/autorizar'"
        only-gasolina
        @authorized="handleOrderAuthorized"
      />
      <q-card-actions align="right" class="bg-grey-2">
        <q-btn flat label="Cerrar" color="grey-8" v-close-popup />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- Modal: Confirmar Eliminación -->
  <BaseDialog v-model="showDelete" mode="delete" @submit="deleteRow">
    <template #delete-message>
      ¿Estás seguro que deseas eliminar esta solicitud de gasolina (#{{
        selectedRow?.id
      }})?
    </template>
  </BaseDialog>

  <!-- Modal: Confirmar Dispersión -->
  <q-dialog v-model="showDispersar" persistent>
    <q-card style="width: 500px; max-width: 90vw">
      <q-card-section class="row items-center q-pb-none bg-primary text-white">
        <q-avatar icon="local_gas_station" color="white" text-color="primary" />
        <span class="q-ml-sm text-h6">Confirmar Dispersión</span>
        <q-space />
        <q-btn icon="close" flat round dense v-close-popup />
      </q-card-section>

      <q-card-section class="q-pt-md text-body1">
        ¿Estás seguro que deseas marcar la solicitud de gasolina
        <strong>#{{ selectedRow?.id }}</strong>
        ({{
          selectedRow?.lts_dispersados ?? selectedRow?.lts_solicitados ?? 0
        }}
        Lts) como <strong>DISPERSADA</strong>?
      </q-card-section>

      <q-card-actions align="right" class="bg-grey-1">
        <q-btn flat label="Cancelar" color="grey-8" v-close-popup />
        <q-btn
          unelevated
          label="Marcar Dispersada"
          color="positive"
          icon="check"
          :loading="savingDispersar"
          @click="submitDispersar"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- Modal: Autorización Masiva de Solicitudes de Gasolina -->
  <q-dialog v-model="showBulkAuthModal" persistent>
    <q-card
      style="width: 1400px; max-width: 96vw; max-height: 92vh"
      class="column no-wrap"
    >
      <!-- Encabezado del Modal -->
      <q-card-section class="row items-center q-pb-sm bg-positive text-white col-auto">
        <q-avatar
          icon="verified"
          color="white"
          text-color="positive"
          size="32px"
        />
        <div class="q-ml-sm">
          <div class="text-h6 text-weight-bold">
            Autorización Masiva de Gasolina
          </div>
          <div class="text-caption text-white-8">
            Autorizar las solicitudes de dispersión seleccionadas
          </div>
        </div>
        <q-space />
        <q-btn
          icon="close"
          flat
          round
          dense
          v-close-popup
          :disable="submittingBulkAuth"
        />
      </q-card-section>

      <!-- Resumen / Estadísticas -->
      <q-card-section class="q-pa-sm bg-grey-2 col-auto">
        <div class="row q-col-gutter-sm text-center">
          <div class="col-12 col-sm-4">
            <q-card flat bordered class="bg-white q-pa-xs">
              <div class="text-caption text-grey-7">
                Solicitudes a Autorizar
              </div>
              <div class="text-h6 text-weight-bolder text-primary">
                {{ selectedRows.length }}
              </div>
            </q-card>
          </div>
          <div class="col-12 col-sm-4">
            <q-card flat bordered class="bg-white q-pa-xs">
              <div class="text-caption text-grey-7">
                Total Litros Solicitados
              </div>
              <div class="text-h6 text-weight-bolder text-amber-9">
                {{ totalLtsSolicitadosSelected }} Lts
              </div>
            </q-card>
          </div>
          <div class="col-12 col-sm-4">
            <q-card flat bordered class="bg-white q-pa-xs">
              <div class="text-caption text-grey-7">
                Total Litros a Autorizar
              </div>
              <div class="text-h6 text-weight-bolder text-positive">
                {{ totalLtsSelected }} Lts
              </div>
            </q-card>
          </div>
        </div>
      </q-card-section>

      <!-- Formulario y Detalle de Solicitudes -->
      <q-card-section class="col scroll q-pa-md" style="min-height: 0">
        <div
          class="text-subtitle2 text-weight-bold text-grey-8 q-mb-xs flex items-center justify-between"
        >
          <span>
            Solicitudes a autorizar (pasarán a estatus "Por dispersar"):
          </span>
          <q-btn
            flat
            dense
            no-caps
            size="sm"
            color="primary"
            label="Restablecer litros originales"
            icon="restart_alt"
            @click="resetBulkLtsToSolicitados"
          />
        </div>

        <q-markup-table
          flat
          bordered
          dense
          wrap-cells
          separator="horizontal"
          class="q-mt-xs"
        >
          <thead class="bg-grey-2">
            <tr>
              <th class="text-left">Folio</th>
              <th class="text-left">Fecha Requerida</th>
              <th class="text-left">Unidad</th>
              <th class="text-left">Solicitante</th>
              <th class="text-right">KM / Foto</th>
              <th class="text-center">Recorrido</th>
              <th class="text-center">Lts Solicitados</th>
              <th class="text-center" style="width: 140px">Lts a Autorizar</th>
              <th class="text-center" style="width: 40px">Quitar</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in selectedRows" :key="row.id">
              <td class="text-left text-weight-bold">
                #{{ row.id }}
              </td>
              <td class="text-left">
                <div v-if="row.fecha_requerida" class="column q-gutter-y-xs">
                  <span class="text-caption text-weight-bold">
                    {{ formatFecha(row.fecha_requerida) }}
                  </span>
                  <div v-if="getFechaRequeridaMeta(row)">
                    <q-badge
                      :color="getFechaRequeridaMeta(row).color"
                      :text-color="
                        getFechaRequeridaMeta(row).badgeTextColor || 'white'
                      "
                      class="text-weight-bold q-px-xs"
                    >
                      <q-icon
                        :name="getFechaRequeridaMeta(row).badgeIcon"
                        size="11px"
                        class="q-mr-xs"
                      />
                      {{ getFechaRequeridaMeta(row).label }}
                    </q-badge>
                  </div>
                </div>
                <span v-else class="text-caption text-grey-5">-</span>
              </td>
              <td class="text-left">
                <div class="text-weight-bold">
                  {{ row.vehicle?.placas || "S/P" }}
                  <span
                    v-if="getVehicleNombre(row.vehicle)"
                    class="text-caption text-grey-8 text-weight-medium q-ml-xs"
                  >
                    ({{ getVehicleNombre(row.vehicle) }})
                  </span>
                </div>
                <div class="text-caption text-grey-7">
                  {{ row.vehicle?.serie || "Sin serie" }}
                </div>
              </td>
              <td class="text-left">
                <div class="text-weight-medium">
                  {{
                    row.solicitante
                      ? `${row.solicitante.nombreCompleto || ""}`.trim() ||
                        row.solicitante.nombreCompleto ||
                        "N/A"
                      : "N/A"
                  }}
                </div>
                <div
                  v-if="Array.isArray(row.cargos) && row.cargos.length > 0"
                  class="text-caption text-grey-7"
                >
                  <div
                    v-for="(cargo, cIdx) in row.cargos"
                    :key="cargo.id || cIdx"
                  >
                    {{
                      cargo.sucursal_cargo?.nombre ||
                      cargo.sucursalCargo?.nombre ||
                      "N/A"
                    }}
                    <template
                      v-if="
                        cargo.depto_cargo?.nombre || cargo.deptoCargo?.nombre
                      "
                    >
                      &bull;
                      {{
                        cargo.depto_cargo?.nombre || cargo.deptoCargo?.nombre
                      }}
                    </template>
                    <strong>({{ formatPorcentaje(cargo.porcentaje) }}%)</strong>
                  </div>
                </div>
                <div v-else class="text-caption text-grey-7">N/A</div>
              </td>
              <td class="text-right">
                <div class="row items-center justify-end no-wrap q-gutter-x-xs">
                  <span class="text-weight-bold text-orange-10">
                    {{ row.km_evento ? formatKm(row.km_evento) : "No reg." }}
                  </span>
                  <q-btn
                    v-if="row.foto_km_url"
                    flat
                    round
                    dense
                    size="sm"
                    color="amber-10"
                    icon="photo_camera"
                    @click="openFotoKmPreview(row)"
                  >
                    <q-tooltip>Ver foto del kilometraje</q-tooltip>
                  </q-btn>
                </div>
              </td>
              <td class="text-center">
                <q-btn
                  v-if="row.recorrido_url"
                  dense
                  outline
                  no-caps
                  size="sm"
                  color="primary"
                  icon="route"
                  label="Ruta"
                  type="a"
                  :href="row.recorrido_url"
                  target="_blank"
                  class="q-px-xs"
                >
                  <q-tooltip>Ver recorrido en Google Maps</q-tooltip>
                </q-btn>
                <span v-else class="text-caption text-grey-5">-</span>
              </td>
              <td class="text-center">
                <q-badge color="amber-10" class="text-weight-bold q-px-sm">
                  {{ row.lts_solicitados || 0 }} Lts
                </q-badge>
              </td>
              <td class="text-center">
                <q-input
                  v-model.number="row.lts_dispersados"
                  type="number"
                  min="1"
                  dense
                  outlined
                  class="q-mx-auto"
                  style="max-width: 120px"
                  :rules="[(val) => (val && val > 0) || 'Mínimo 1']"
                  hide-bottom-space
                />
              </td>
              <td class="text-center">
                <q-btn
                  flat
                  round
                  dense
                  color="negative"
                  icon="close"
                  size="sm"
                  @click="removeSelectedRow(row.id)"
                >
                  <q-tooltip>Excluir esta solicitud del lote</q-tooltip>
                </q-btn>
              </td>
            </tr>
          </tbody>
        </q-markup-table>
      </q-card-section>

      <!-- Botones de Acción -->
      <q-separator />
      <q-card-actions align="right" class="bg-grey-1 q-pa-sm col-auto">
        <q-btn
          flat
          label="Cancelar"
          color="grey-8"
          v-close-popup
          :disable="submittingBulkAuth"
        />
        <q-btn
          unelevated
          color="positive"
          icon="verified"
          :label="`Confirmar y Autorizar (${selectedRows.length})`"
          :loading="submittingBulkAuth"
          :disable="selectedRows.length === 0 || hasInvalidBulkLts"
          @click="submitBulkAuth"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- Modal: Resumen y Confirmación de Dispersión Masiva (Manuales y Automáticas Por dispersar) -->
  <q-dialog v-model="showBulkDispersarModal" persistent>
    <q-card style="width: 960px; max-width: 96vw">
      <q-card-section
        class="row items-center justify-between text-white q-py-sm"
        :class="activeTab === 'automaticas' ? 'bg-deep-purple' : 'bg-teal'"
      >
        <div class="row items-center q-gutter-x-sm">
          <q-icon name="done_all" size="28px" />
          <div>
            <div class="text-h6 text-weight-bold">
              Confirmar Dispersión Masiva de Gasolina
              {{ activeTab === "automaticas" ? "(Automáticas)" : "(Manuales)" }}
            </div>
            <div
              class="text-caption"
              :class="
                activeTab === 'automaticas'
                  ? 'text-deep-purple-1'
                  : 'text-teal-1'
              "
            >
              Resumen de {{ selectedDispersarRows.length }} solicitud(es)
              {{ activeTab === "automaticas" ? "automática(s)" : "manual(es)" }}
              que se marcarán como Dispersada
              <span v-if="activeTab === 'automaticas'">
                — puedes ajustar los litros dispersados por unidad
              </span>
            </div>
          </div>
        </div>
        <q-btn
          icon="close"
          flat
          round
          dense
          v-close-popup
          :disable="submittingBulkDispersar"
        />
      </q-card-section>

      <q-card-section
        class="q-pa-md"
        style="max-height: 68vh; overflow-y: auto"
      >
        <div class="row q-col-gutter-sm q-mb-md">
          <div class="col-12 col-sm-6">
            <q-card
              flat
              bordered
              class="q-pa-sm"
              :class="
                activeTab === 'automaticas' ? 'bg-deep-purple-1' : 'bg-teal-1'
              "
            >
              <div
                class="text-caption"
                :class="
                  activeTab === 'automaticas'
                    ? 'text-deep-purple-9'
                    : 'text-teal-9'
                "
              >
                Solicitudes a marcar como dispersadas
              </div>
              <div
                class="text-h5 text-weight-bold"
                :class="
                  activeTab === 'automaticas'
                    ? 'text-deep-purple-10'
                    : 'text-teal-10'
                "
              >
                {{ selectedDispersarRows.length }} solicitud(es)
              </div>
            </q-card>
          </div>
          <div class="col-12 col-sm-6">
            <q-card flat bordered class="bg-amber-1 q-pa-sm">
              <div class="text-caption text-amber-10">
                Total de litros a dispersar
              </div>
              <div class="text-h5 text-weight-bold text-amber-10">
                {{ totalLtsSelectedDispersar.toLocaleString("es-MX") }} Lts
              </div>
            </q-card>
          </div>
        </div>

        <q-markup-table flat bordered dense separator="cell" wrap-cells>
          <thead class="bg-grey-2 text-grey-9">
            <tr>
              <th class="text-left">Folio</th>
              <th class="text-left">Unidad / Placas</th>
              <th class="text-left">Solicitante / Cargos</th>
              <th class="text-center">Fecha Requerida</th>
              <th class="text-right">Litros a Dispersar</th>
              <th class="text-center">Quitar</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in selectedDispersarRows" :key="row.id">
              <td class="text-left text-weight-bold text-primary">
                #{{ row.id }}
              </td>
              <td class="text-left">
                <div class="text-weight-bold">
                  {{ row.vehicle?.placas || "S/P" }}
                  <span
                    v-if="getVehicleNombre(row.vehicle)"
                    class="text-caption text-grey-8 text-weight-medium q-ml-xs"
                  >
                    ({{ getVehicleNombre(row.vehicle) }})
                  </span>
                </div>
                <div class="text-caption text-grey-7">
                  {{ row.vehicle?.serie || "Sin serie" }}
                </div>
              </td>
              <td class="text-left">
                <div class="text-weight-medium">
                  {{ row.solicitante?.nombreCompleto || "N/A" }}
                </div>
                <div
                  v-if="Array.isArray(row.cargos) && row.cargos.length > 0"
                  class="text-caption text-grey-7"
                >
                  <div
                    v-for="(cargo, cIdx) in row.cargos"
                    :key="cargo.id || cIdx"
                  >
                    {{
                      cargo.sucursal_cargo?.nombre ||
                      cargo.sucursalCargo?.nombre ||
                      "N/A"
                    }}
                    <template
                      v-if="
                        cargo.depto_cargo?.nombre || cargo.deptoCargo?.nombre
                      "
                    >
                      / {{ cargo.depto_cargo?.nombre || cargo.deptoCargo?.nombre }}
                    </template>
                    <strong>({{ formatPorcentaje(cargo.porcentaje) }}%)</strong>
                  </div>
                </div>
              </td>
              <td class="text-center text-caption">
                {{ formatFecha(row.fecha_requerida) }}
              </td>
              <td class="text-right">
                <div
                  v-if="activeTab === 'automaticas'"
                  class="column items-end q-gutter-y-xs"
                >
                  <q-input
                    v-model.number="row.lts_a_dispersar"
                    type="number"
                    min="0"
                    step="1"
                    suffix="L"
                    outlined
                    dense
                    bg-color="white"
                    style="width: 115px"
                    :disable="submittingBulkDispersar"
                    :error="
                      row.lts_a_dispersar === null ||
                      row.lts_a_dispersar === '' ||
                      isNaN(Number(row.lts_a_dispersar)) ||
                      Number(row.lts_a_dispersar) < 0
                    "
                    hide-bottom-space
                  />
                  <span class="text-caption text-grey-7">
                    Solicitados: {{ row.lts_solicitados ?? 0 }} L
                  </span>
                </div>
                <q-badge
                  v-else
                  color="teal"
                  class="q-px-sm q-py-xs text-weight-bold"
                >
                  {{ row.lts_a_dispersar ?? 0 }} Lts
                </q-badge>
              </td>
              <td class="text-center">
                <q-btn
                  flat
                  round
                  dense
                  size="sm"
                  color="negative"
                  icon="close"
                  :disable="submittingBulkDispersar"
                  @click="removeFromBulkDispersar(row.id)"
                >
                  <q-tooltip>Quitar de este lote</q-tooltip>
                </q-btn>
              </td>
            </tr>
          </tbody>
        </q-markup-table>
      </q-card-section>

      <q-separator />

      <q-card-actions align="right" class="bg-grey-1 q-pa-sm">
        <q-btn
          flat
          label="Cancelar"
          color="grey-8"
          v-close-popup
          :disable="submittingBulkDispersar"
        />
        <q-btn
          unelevated
          :color="activeTab === 'automaticas' ? 'deep-purple' : 'teal'"
          icon="done_all"
          :label="`Confirmar y Marcar como Dispersadas (${selectedDispersarRows.length})`"
          no-caps
          class="text-weight-bold q-px-md"
          :loading="submittingBulkDispersar"
          :disable="
            selectedDispersarRows.length === 0 || hasInvalidBulkDispersarLts
          "
          @click="submitBulkDispersar"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- Modal Configuración de Dispersión Automática Semanal -->
  <GasolinaAutomaticaDialog
    v-model="showAutomaticaModal"
    :vehicles="catalogs.vehicles"
  />

  <!-- Modal: Ver Foto del Kilometraje Real para Match -->
  <q-dialog v-model="showFotoKmDialog">
    <q-card style="width: 760px; max-width: 96vw">
      <q-card-section
        class="row items-center justify-between bg-primary text-white q-py-sm"
      >
        <div class="row items-center q-gutter-x-sm">
          <q-icon name="photo_camera" size="24px" />
          <div>
            <div class="text-subtitle1 text-weight-bold">
              Evidencia de Kilometraje - Solicitud #{{ fotoKmRow?.id }} ({{
                fotoKmRow?.vehicle?.placas || "S/P"
              }})
            </div>
            <div class="text-caption text-blue-1">
              Verifica que la foto coincida con el kilometraje capturado
            </div>
          </div>
        </div>
        <q-btn icon="close" flat round dense v-close-popup />
      </q-card-section>

      <q-card-section
        class="q-py-sm q-px-md bg-amber-1 row items-center justify-between"
      >
        <div class="text-subtitle2 text-grey-9">
          Kilometraje Capturado en Solicitud:
        </div>
        <q-badge
          color="orange-10"
          text-color="white"
          class="text-subtitle1 text-weight-bolder q-px-md q-py-xs"
        >
          <q-icon name="speed" size="18px" class="q-mr-xs" />
          {{ fotoKmRow?.km_evento ? formatKm(fotoKmRow.km_evento) : "No reg." }}
        </q-badge>
      </q-card-section>

      <q-separator />

      <q-card-section class="q-pa-sm bg-grey-10 flex flex-center">
        <img
          v-if="fotoKmRow?.foto_km_url"
          :src="fotoKmRow.foto_km_url"
          alt="Foto Kilometraje"
          style="max-width: 100%; max-height: 72vh; object-fit: contain"
        />
      </q-card-section>

      <q-card-actions align="between" class="bg-grey-2 q-px-md">
        <q-btn
          v-if="fotoKmRow?.foto_km_url"
          flat
          dense
          no-caps
          color="primary"
          icon="open_in_new"
          label="Abrir imagen en pestaña nueva"
          type="a"
          :href="fotoKmRow.foto_km_url"
          target="_blank"
        />
        <q-btn flat label="Cerrar" color="grey-8" v-close-popup />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- Modal: Descargar Reporte en Excel de Dispersiones y Rutas -->
  <q-dialog v-model="showExportModal" persistent>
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
          <div class="column q-gutter-y-xs bg-grey-1 q-pa-sm rounded-borders border-grey">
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
          <div class="column q-gutter-y-xs bg-grey-1 q-pa-sm rounded-borders border-grey">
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
            <div
              v-for="opt in exportEstatusOptions"
              :key="opt.id"
              class="col-6"
            >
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
import { ref, computed, onMounted, watch } from "vue";
import { useRoute } from "vue-router";
import { date, useQuasar } from "quasar";
import { useAuthStore } from "src/stores/auth";
import { api } from "src/boot/axios";
import {
  sendRequest,
  dataIncomplete,
  checkRole,
  checkPuestoIncludes,
} from "src/boot/functions";

import BaseDialog from "src/bases/BaseDialog.vue";
import ServiceCard from "src/components/CoordinacionCompras/ServiceCard.vue";
import GasolinaForm from "src/components/CoordinacionCompras/GasolinaForm.vue";
import GasolinaAutomaticaDialog from "src/components/CoordinacionCompras/GasolinaAutomaticaDialog.vue";

const props = defineProps({
  onlyMyUnit: {
    type: Boolean,
    default: false,
  },
});

const route = useRoute();
const authStore = useAuthStore();
const $q = useQuasar();

const onlyMyUnit = computed(() => {
  return props.onlyMyUnit || route.path === "/dispersionGasolina";
});

const assignedVehicle = ref(null);
const assignedVehicles = ref([]);

const rows = ref([]);
const loading = ref(false);
const selectedRow = ref(null);
const add = ref(null);
const showAdd = ref(false);
const edit = ref(null);
const showEdit = ref(false);
const saving = ref(false);
const showDelete = ref(false);
const showShow = ref(false);
const showDispersar = ref(false);
const savingDispersar = ref(false);
const showFotoKmDialog = ref(false);
const fotoKmRow = ref(null);

const openFotoKmPreview = (row) => {
  if (!row?.foto_km_url) return;
  fotoKmRow.value = row;
  showFotoKmDialog.value = true;
};

const showExportModal = ref(false);
const exportingExcel = ref(false);
const exportForm = ref({
  periodo: "esta_semana",
  tipo_solicitud: "ambas",
  estatus_ids: [],
  fecha_desde: date.formatDate(new Date(), "YYYY-MM-DD"),
  fecha_hasta: date.formatDate(new Date(), "YYYY-MM-DD"),
});

const exportEstatusOptions = computed(() => {
  return [
    {
      id: estatusSolicitadoId.value ? Number(estatusSolicitadoId.value) : null,
      label: "Solicitado",
      color: "primary",
    },
    {
      id: estatusPorDispersarId.value
        ? Number(estatusPorDispersarId.value)
        : null,
      label: "Por dispersar",
      color: "orange-9",
    },
    {
      id: estatusDispersadoId.value ? Number(estatusDispersadoId.value) : null,
      label: "Dispersadas",
      color: "positive",
    },
    {
      id: estatusNoAutorizadoId.value
        ? Number(estatusNoAutorizadoId.value)
        : null,
      label: "No Autorizadas",
      color: "negative",
    },
  ].filter((o) => Boolean(o.id));
});

const selectAllExportEstatus = () => {
  exportForm.value.estatus_ids = exportEstatusOptions.value.map((o) => o.id);
};

const openExportModal = () => {
  exportForm.value.periodo = "esta_semana";
  exportForm.value.tipo_solicitud = "ambas";
  selectAllExportEstatus();
  exportForm.value.fecha_desde = date.formatDate(new Date(), "YYYY-MM-DD");
  exportForm.value.fecha_hasta = date.formatDate(new Date(), "YYYY-MM-DD");
  showExportModal.value = true;
};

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
      ...filterForm.value,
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
      only_my_unit: onlyMyUnit.value,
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
      showExportModal.value = false;
    }
  } catch (error) {
    console.error("Error al exportar reporte en Excel:", error);
  } finally {
    exportingExcel.value = false;
  }
};

// Estado de selección masiva y modal de autorización de golpe
const selectedRows = ref([]);
const showBulkAuthModal = ref(false);
const showAutomaticaModal = ref(false);
const submittingBulkAuth = ref(false);

const canAuthorizeGasolina = computed(() => {
  return (
    checkPuestoIncludes("Director administrativo") ||
    checkRole("Director administrativo") ||
    checkPuestoIncludes("Coordinador de compras") ||
    checkRole("Coordinador de compras") ||
    checkRole("Admin")
  );
});

const canExportExcel = computed(() => {
  return (
    checkRole("Admin") ||
    checkRole("Director administrativo") ||
    checkPuestoIncludes("Director administrativo") ||
    checkRole("Coordinador de compras") ||
    checkPuestoIncludes("Coordinador de compras")
  );
});

const isRowSolicitado = (row) => {
  if (!row) return false;

  // 1. Relación directa 'estatus' (ej: row.estatus = { nombre: 'Solicitado' })
  const nombreDirecto = (row.estatus?.nombre || "").trim().toLowerCase();
  if (nombreDirecto) {
    return nombreDirecto === "solicitado";
  }

  // 2. ID del estatus Solicitado cargado de status_counts o catálogos
  const solicitadoId =
    statusCounts.value?.solicitado_id ||
    catalogs.value?.estatus?.find(
      (e) => (e.nombre || "").trim().toLowerCase() === "solicitado"
    )?.id;

  if (solicitadoId && Number(row.estatus_id) === Number(solicitadoId)) {
    return true;
  }

  // 3. Bitácora (último movimiento)
  const bitacora = row.bitacora || [];
  if (bitacora.length > 0) {
    const bitacoraSorted = [...bitacora].sort((a, b) => {
      const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
      if (timeB !== timeA) return timeB - timeA;
      return (b.id || 0) - (a.id || 0);
    });
    const nombreBitacora = (bitacoraSorted[0]?.estatus?.nombre || "")
      .trim()
      .toLowerCase();
    if (nombreBitacora) {
      return nombreBitacora === "solicitado";
    }
  }

  return false;
};

const canSelectRow = (row) => {
  return canAuthorizeGasolina.value && isRowSolicitado(row);
};

const isRowSelected = (id) => {
  return selectedRows.value.some((r) => Number(r.id) === Number(id));
};

const toggleRowSelection = (row, val) => {
  // Asegurar que solo se pueda activar si la solicitud está en estatus Solicitado y no hay selección de Por dispersar
  if (!isRowSolicitado(row)) return;
  if (val && selectedDispersarRows.value.length > 0) return;

  if (val) {
    if (!isRowSelected(row.id)) {
      selectedRows.value.push({
        ...row,
        lts_dispersados: row.lts_dispersados ?? row.lts_solicitados ?? null,
      });
    }
  } else {
    selectedRows.value = selectedRows.value.filter(
      (r) => Number(r.id) !== Number(row.id)
    );
  }
};

const selectableRowsOnPage = computed(() => {
  return rows.value.filter((r) => canSelectRow(r));
});

const allSelectedOnPage = computed(() => {
  return (
    selectableRowsOnPage.value.length > 0 &&
    selectableRowsOnPage.value.every((r) => isRowSelected(r.id))
  );
});

const someSelectedOnPage = computed(() => {
  return (
    selectableRowsOnPage.value.some((r) => isRowSelected(r.id)) &&
    !allSelectedOnPage.value
  );
});

const toggleSelectAllOnPage = (val) => {
  if (val) {
    if (selectedDispersarRows.value.length > 0) return;
    selectableRowsOnPage.value.forEach((r) => {
      if (isRowSolicitado(r) && !isRowSelected(r.id)) {
        selectedRows.value.push({
          ...r,
          lts_dispersados: r.lts_dispersados ?? r.lts_solicitados ?? null,
        });
      }
    });
  } else {
    const pageIds = selectableRowsOnPage.value.map((r) => Number(r.id));
    selectedRows.value = selectedRows.value.filter(
      (r) => !pageIds.includes(Number(r.id))
    );
  }
};

const selectPendingOnPage = () => {
  if (selectedDispersarRows.value.length > 0) return;
  selectableRowsOnPage.value.forEach((r) => {
    if (isRowSolicitado(r) && !isRowSelected(r.id)) {
      selectedRows.value.push({
        ...r,
        lts_dispersados: r.lts_dispersados ?? r.lts_solicitados ?? null,
      });
    }
  });
};

const showBulkDispersarModal = ref(false);
const selectedDispersarRows = ref([]);
const submittingBulkDispersar = ref(false);

const canDispersarGasolina = computed(() => {
  return checkPuestoIncludes("Coordinador de compras");
});

const showCheckboxColumn = computed(() => {
  return canAuthorizeGasolina.value || canDispersarGasolina.value;
});

const isRowPorDispersar = (row) => {
  if (!row) return false;
  const estatusNombre = (getOrdenEstatus(row)?.nombre || "")
    .trim()
    .toLowerCase();
  if (estatusNombre === "por dispersar") return true;
  if (
    estatusPorDispersarId.value &&
    Number(row.estatus_id) === Number(estatusPorDispersarId.value)
  ) {
    return true;
  }
  return false;
};

const canSelectDispersarRow = (row) => {
  if (!canDispersarGasolina.value || !isRowPorDispersar(row)) return false;
  if (activeTab.value === "automaticas") {
    return Boolean(row.is_automatica);
  }
  return !row.is_automatica;
};

const isRowDispersarSelected = (id) => {
  return selectedDispersarRows.value.some((r) => Number(r.id) === Number(id));
};

const toggleDispersarRowSelection = (row, val) => {
  if (!canSelectDispersarRow(row)) return;
  if (val && selectedRows.value.length > 0) return;
  if (val) {
    if (!isRowDispersarSelected(row.id)) {
      selectedDispersarRows.value.push({
        ...row,
        lts_a_dispersar: Number(
          row.lts_dispersados ?? row.lts_solicitados ?? 0
        ),
      });
    }
  } else {
    selectedDispersarRows.value = selectedDispersarRows.value.filter(
      (r) => Number(r.id) !== Number(row.id)
    );
  }
};

const selectableDispersarRowsOnPage = computed(() => {
  return rows.value.filter((r) => canSelectDispersarRow(r));
});

const allDispersarSelectedOnPage = computed(() => {
  return (
    selectableDispersarRowsOnPage.value.length > 0 &&
    selectableDispersarRowsOnPage.value.every((r) =>
      isRowDispersarSelected(r.id)
    )
  );
});

const someDispersarSelectedOnPage = computed(() => {
  return (
    selectableDispersarRowsOnPage.value.some((r) =>
      isRowDispersarSelected(r.id)
    ) && !allDispersarSelectedOnPage.value
  );
});

const toggleSelectAllDispersarOnPage = (val) => {
  if (val) {
    if (selectedRows.value.length > 0) return;
    selectableDispersarRowsOnPage.value.forEach((r) => {
      if (canSelectDispersarRow(r) && !isRowDispersarSelected(r.id)) {
        selectedDispersarRows.value.push({
          ...r,
          lts_a_dispersar: Number(r.lts_dispersados ?? r.lts_solicitados ?? 0),
        });
      }
    });
  } else {
    const pageIds = selectableDispersarRowsOnPage.value.map((r) =>
      Number(r.id)
    );
    selectedDispersarRows.value = selectedDispersarRows.value.filter(
      (r) => !pageIds.includes(Number(r.id))
    );
  }
};

const headerCheckboxMode = computed(() => {
  if (activeTab.value === "automaticas" && canDispersarGasolina.value) {
    return "dispersar";
  }
  if (selectedDispersarRows.value.length > 0) {
    return "dispersar";
  }
  if (selectedRows.value.length > 0) {
    return "autorizar";
  }
  if (
    canDispersarGasolina.value &&
    activeTab.value === "manuales" &&
    (isEstatusActive(estatusPorDispersarId.value) ||
      !canAuthorizeGasolina.value ||
      (selectableRowsOnPage.value.length === 0 &&
        selectableDispersarRowsOnPage.value.length > 0))
  ) {
    return "dispersar";
  }
  return "autorizar";
});

const clearDispersarSelection = () => {
  selectedDispersarRows.value = [];
};

const totalLtsSelectedDispersar = computed(() => {
  return selectedDispersarRows.value.reduce((acc, cur) => {
    const val = Number(
      cur.lts_a_dispersar ?? cur.lts_dispersados ?? cur.lts_solicitados ?? 0
    );
    return acc + (isNaN(val) || val < 0 ? 0 : val);
  }, 0);
});

const hasInvalidBulkDispersarLts = computed(() => {
  if (activeTab.value !== "automaticas") return false;
  return selectedDispersarRows.value.some(
    (r) =>
      r.lts_a_dispersar === null ||
      r.lts_a_dispersar === undefined ||
      r.lts_a_dispersar === "" ||
      isNaN(Number(r.lts_a_dispersar)) ||
      Number(r.lts_a_dispersar) < 0
  );
});

const removeFromBulkDispersar = (id) => {
  selectedDispersarRows.value = selectedDispersarRows.value.filter(
    (r) => Number(r.id) !== Number(id)
  );
  if (selectedDispersarRows.value.length === 0) {
    showBulkDispersarModal.value = false;
  }
};

const openBulkDispersarModal = () => {
  if (selectedDispersarRows.value.length === 0) return;
  showBulkDispersarModal.value = true;
};

const submitBulkDispersar = async () => {
  if (selectedDispersarRows.value.length === 0 || hasInvalidBulkDispersarLts.value) {
    return;
  }
  submittingBulkDispersar.value = true;
  try {
    const items = selectedDispersarRows.value.map((r) => ({
      id: Number(r.id),
      lts_dispersados: Number(
        r.lts_a_dispersar ?? r.lts_dispersados ?? r.lts_solicitados ?? 0
      ),
    }));
    const res = await sendRequest(
      "POST",
      { items },
      "/api/gasolina/dispersar-masivo",
      ""
    );
    if (res) {
      $q.notify({
        type: "positive",
        message: `${items.length} solicitud(es) marcada(s) como dispersada(s) correctamente.`,
        position: "top",
      });
      selectedDispersarRows.value = [];
      showBulkDispersarModal.value = false;
      getRows(current_page.value);
      getForms();
    }
  } finally {
    submittingBulkDispersar.value = false;
  }
};

const clearSelection = () => {
  selectedRows.value = [];
};

const totalLtsSolicitadosSelected = computed(() => {
  return selectedRows.value.reduce(
    (acc, cur) => acc + Number(cur.lts_solicitados || 0),
    0
  );
});

const totalLtsSelected = computed(() => {
  return selectedRows.value.reduce(
    (acc, cur) => acc + Number(cur.lts_dispersados || cur.lts_solicitados || 0),
    0
  );
});

const hasInvalidBulkLts = computed(() => {
  return selectedRows.value.some(
    (r) => !r.lts_dispersados || Number(r.lts_dispersados) <= 0
  );
});

const resetBulkLtsToSolicitados = () => {
  selectedRows.value.forEach((r) => {
    r.lts_dispersados = r.lts_solicitados || 0;
  });
};

const removeSelectedRow = (id) => {
  selectedRows.value = selectedRows.value.filter(
    (r) => Number(r.id) !== Number(id)
  );
  if (selectedRows.value.length === 0) {
    showBulkAuthModal.value = false;
  }
};

const openBulkAuthModal = () => {
  // Filtrar estrictamente solo las que están en estatus Solicitado
  selectedRows.value = selectedRows.value.filter((r) => isRowSolicitado(r));
  if (selectedRows.value.length === 0) return;
  selectedRows.value.forEach((r) => {
    if (!r.lts_dispersados || Number(r.lts_dispersados) <= 0) {
      r.lts_dispersados = r.lts_solicitados || 0;
    }
  });
  showBulkAuthModal.value = true;
};

const submitBulkAuth = async () => {
  // Asegurar que solo se envíen solicitudes válidas en estatus Solicitado
  const validSolicitudes = selectedRows.value.filter((r) => isRowSolicitado(r));
  if (validSolicitudes.length === 0) {
    $q.notify({
      type: "warning",
      message: "No hay solicitudes en estatus Solicitado para autorizar.",
      position: "top",
    });
    return;
  }

  submittingBulkAuth.value = true;
  try {
    const payload = {
      solicitudes: validSolicitudes.map((r) => ({
        id: r.id,
        lts_dispersados: Number(r.lts_dispersados || r.lts_solicitados || 0),
      })),
      comentarios: null,
    };

    let res = null;
    try {
      res = await sendRequest(
        "POST",
        payload,
        "/api/gasolina/autorizar-masivo",
        ""
      );
    } catch (apiErr) {
      console.warn("Fallback a llamadas individuales:", apiErr);
      const promises = payload.solicitudes.map((item) =>
        sendRequest(
          "POST",
          {
            dispersion_id: item.id,
            autorizado: true,
            lts_dispersados: item.lts_dispersados,
            comentarios: payload.comentarios,
          },
          "/api/gasolina/autorizar",
          ""
        )
      );
      res = await Promise.all(promises);
    }

    if (res) {
      $q.notify({
        type: "positive",
        message: `Se autorizaron correctamente ${validSolicitudes.length} solicitudes de gasolina.`,
        position: "top",
      });
      showBulkAuthModal.value = false;
      selectedRows.value = [];
      await getRows(current_page.value);
      await getForms();
    }
  } catch (error) {
    console.error("Error al autorizar solicitudes masivas:", error);
  } finally {
    submittingBulkAuth.value = false;
  }
};

const expandedIds = ref([]);
const allExpanded = ref(false);

const next_page_url = ref("");
const prev_page_url = ref("");
const last_page = ref(0);
const current_page = ref(1);
const totalRegistros = ref(0);

const catalogs = ref({
  next_id: null,
  vehicles: [],
  empleados: [],
  sucursales_cargo: [],
  deptos_cargo: [],
  estatus: [],
});

const filteredVehicles = ref([]);
const filteredSucursalesCargo = ref([]);

const activeTab = ref("manuales");

const filterForm = ref({
  search: null,
  vehicle_id: null,
  suc_cargo_id: null,
  depto_cargo_id: null,
  estatus_id: null,
  is_automatica: false,
});

const statusCounts = ref({
  solicitado: 0,
  por_dispersar: 0,
  dispersado: 0,
  no_autorizado: 0,
  manuales: 0,
  automaticas: 0,
  solicitado_id: null,
  por_dispersar_id: null,
  dispersado_id: null,
  no_autorizado_id: null,
});

const estatusSolicitadoId = computed(() => {
  return (
    statusCounts.value?.solicitado_id ||
    catalogs.value?.estatus?.find(
      (e) => (e.nombre || "").trim().toLowerCase() === "solicitado"
    )?.id ||
    null
  );
});

const estatusPorDispersarId = computed(() => {
  return (
    statusCounts.value?.por_dispersar_id ||
    catalogs.value?.estatus?.find(
      (e) => (e.nombre || "").trim().toLowerCase() === "por dispersar"
    )?.id ||
    null
  );
});

const estatusDispersadoId = computed(() => {
  return (
    statusCounts.value?.dispersado_id ||
    catalogs.value?.estatus?.find(
      (e) => (e.nombre || "").trim().toLowerCase() === "dispersada"
    )?.id ||
    null
  );
});

const estatusNoAutorizadoId = computed(() => {
  return (
    statusCounts.value?.no_autorizado_id ||
    catalogs.value?.estatus?.find(
      (e) => (e.nombre || "").trim().toLowerCase() === "no autorizado"
    )?.id ||
    null
  );
});

const countPorRevisar = computed(() => {
  if (
    statusCounts.value &&
    statusCounts.value.solicitado !== undefined &&
    statusCounts.value.solicitado !== null
  ) {
    return Number(statusCounts.value.solicitado);
  }
  return rows.value.filter(
    (r) =>
      Number(r.estatus_id) === Number(estatusSolicitadoId.value) ||
      (r.estatus?.nombre || "").trim().toLowerCase() === "solicitado"
  ).length;
});

const countPorDispersar = computed(() => {
  if (
    statusCounts.value &&
    statusCounts.value.por_dispersar !== undefined &&
    statusCounts.value.por_dispersar !== null
  ) {
    return Number(statusCounts.value.por_dispersar);
  }
  return rows.value.filter(
    (r) =>
      Number(r.estatus_id) === Number(estatusPorDispersarId.value) ||
      (r.estatus?.nombre || "").trim().toLowerCase() === "por dispersar"
  ).length;
});

const countManuales = computed(() => {
  if (
    statusCounts.value &&
    statusCounts.value.manuales !== undefined &&
    statusCounts.value.manuales !== null
  ) {
    return Number(statusCounts.value.manuales);
  }
  return rows.value.filter((r) => !r.is_automatica).length;
});

const countAutomaticas = computed(() => {
  if (
    statusCounts.value &&
    statusCounts.value.automaticas !== undefined &&
    statusCounts.value.automaticas !== null
  ) {
    return Number(statusCounts.value.automaticas);
  }
  return rows.value.filter((r) => Boolean(r.is_automatica)).length;
});

const isEstatusActive = (estatusId) => {
  return (
    estatusId !== null &&
    estatusId !== undefined &&
    filterForm.value.estatus_id !== null &&
    filterForm.value.estatus_id !== undefined &&
    Number(filterForm.value.estatus_id) === Number(estatusId)
  );
};

const filterByStatus = (estatusId) => {
  if (!estatusId) return;
  if (isEstatusActive(estatusId)) {
    filterForm.value.estatus_id = null;
  } else {
    filterForm.value.estatus_id = estatusId;
  }
  getRows(1);
};

const onTabChange = (tabName) => {
  filterForm.value.is_automatica = tabName === "automaticas";
  filterForm.value.estatus_id = null;
  selectedDispersarRows.value = [];
  getRows(1);
};

const clearStatusFilter = () => {
  filterForm.value.estatus_id = null;
  getRows(1);
};

const hasActiveFilters = computed(() => {
  return Boolean(
    filterForm.value.search ||
      filterForm.value.vehicle_id ||
      filterForm.value.suc_cargo_id ||
      filterForm.value.depto_cargo_id ||
      filterForm.value.estatus_id
  );
});

const toggleUnitFilter = (vehicleId) => {
  if (assignedVehicles.value.length <= 1) return;
  if (Number(filterForm.value.vehicle_id) === Number(vehicleId)) {
    filterForm.value.vehicle_id = null;
  } else {
    filterForm.value.vehicle_id = vehicleId;
  }
  getRows(1);
};

const clearFilters = () => {
  filterForm.value = {
    search: null,
    vehicle_id: null,
    suc_cargo_id: null,
    depto_cargo_id: null,
    estatus_id: null,
    is_automatica: activeTab.value === "automaticas",
  };
  getRows(1);
};

const columns = [
  {
    name: "folio",
    align: "left",
    field: "id",
    label: "Folio",
    sortable: true,
  },
  {
    name: "fecha",
    align: "left",
    field: "created_at",
    label: "Fecha Solicitud",
    sortable: true,
  },
  {
    name: "fecha_requerida",
    align: "left",
    field: "fecha_requerida",
    label: "Fecha Requerida",
    sortable: true,
  },
  {
    name: "estatus",
    align: "center",
    field: "estatus",
    label: "Estatus",
  },
  {
    name: "cargo",
    align: "left",
    field: "cargo",
    label: "Sucursal / Depto / Solicitante",
  },
  {
    name: "unidad",
    align: "left",
    field: "unidad",
    label: "Unidad / Placas",
  },
  {
    name: "lts_solicitados",
    align: "center",
    field: "lts_solicitados",
    label: "Lts. Solicitados",
  },
  {
    name: "lts_dispersados",
    align: "center",
    field: "lts_dispersados",
    label: "Lts. Dispersados",
  },
  {
    name: "km",
    align: "right",
    field: "km_evento",
    label: "KM Carga",
  },
  {
    name: "recorrido",
    align: "center",
    field: "recorrido_url",
    label: "Recorrido",
  },
];

const canEdit = (row) => {
  const isAdmin = checkRole("Admin");
  const isCoordinadorCompras = checkPuestoIncludes("Coordinador de compras");
  const isDirectorAdmin = checkRole("Director administrativo");
  const estatus = getOrdenEstatus(row)?.nombre;
  return (
    isAdmin ||
    (isCoordinadorCompras && estatus !== "Solicitado") ||
    isDirectorAdmin ||
    estatus === "Solicitado"
  );
};

const canMarcarDispersada = (row) => {
  const estatus = (getOrdenEstatus(row)?.nombre || "").trim().toLowerCase();
  const isCoordinadorCompras = checkPuestoIncludes("Coordinador de compras");
  return estatus === "por dispersar" && isCoordinadorCompras;
};

const getOrdenEstatus = (row) => {
  if (row?.estatus) return row.estatus;
  const bitacora = getBitacora(row);
  if (bitacora.length > 0 && bitacora[0]?.estatus) {
    return bitacora[0].estatus;
  }
  return null;
};

const getBitacora = (row) => {
  const list = row?.bitacora || [];
  return [...list].sort((a, b) => {
    const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
    const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
    if (timeB !== timeA) return timeB - timeA;
    return (b.id || 0) - (a.id || 0);
  });
};

const getUsuarioNombre = (item) => {
  const empleado = item?.user?.empleado;
  if (empleado) {
    if (empleado.nombreCompleto) return empleado.nombreCompleto;
    const partes = [
      empleado.nombre,
      empleado.segundo_nombre,
      empleado.apellido_paterno,
      empleado.apellido_materno,
    ]
      .filter(Boolean)
      .join(" ");
    if (partes.trim()) return partes;
  }
  return item?.user?.name || "Sin usuario";
};

const formatFechaHora = (fechaStr) => {
  if (!fechaStr) return "-";
  return date.formatDate(fechaStr, "DD/MM/YYYY hh:mm A");
};

const formatRemainingDiff = (diffMinutes) => {
  const absMins = Math.round(Math.abs(diffMinutes));
  if (absMins < 60) {
    return `${absMins} min`;
  }
  const hours = Math.floor(absMins / 60);
  const mins = absMins % 60;
  if (hours < 24) {
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  }
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `${days}d ${remHours}h` : `${days} día(s)`;
};

const getFechaRequeridaMeta = (row) => {
  if (!row?.fecha_requerida) return null;
  const datePart = String(row.fecha_requerida).slice(0, 10);
  const parts = datePart.split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;

  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  target.setHours(0, 0, 0, 0);

  const estatusNombre = (getOrdenEstatus(row)?.nombre || "")
    .trim()
    .toLowerCase();

  // Si ya fue dispersada o no autorizada, mostrar indicador neutro
  if (estatusNombre === "dispersada" || estatusNombre === "no autorizado") {
    return null;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffDays = Math.round(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );

  // 1. Vencida (día anterior a hoy)
  if (diffDays < 0) {
    const absDays = Math.abs(diffDays);
    const labelElapsed = absDays === 1 ? "1 día" : `${absDays} días`;
    return {
      color: "negative",
      textColor: "text-negative",
      icon: "notification_important",
      badgeIcon: "priority_high",
      label: `Vencida · Hace ${labelElapsed}`,
      tooltip: `La fecha requerida venció hace ${labelElapsed} y sigue pendiente de dispersión`,
    };
  }

  // 2. Para hoy
  if (diffDays === 0) {
    return {
      color: "deep-orange",
      textColor: "text-deep-orange-9",
      icon: "today",
      badgeIcon: "schedule",
      label: "Para hoy",
      tooltip: "Requerida para el día de hoy",
    };
  }

  // 3. Para mañana
  if (diffDays === 1) {
    return {
      color: "amber-9",
      textColor: "text-amber-10",
      icon: "event",
      badgeIcon: "hourglass_top",
      label: "Para mañana",
      tooltip: "Requerida para mañana",
    };
  }

  // 4. Programada (> 1 día)
  return {
    color: "blue-grey-6",
    textColor: "text-primary",
    icon: "event_available",
    badgeIcon: "event_available",
    label: `En ${diffDays} días`,
    tooltip: `Programada para dentro de ${diffDays} días`,
  };
};

const isExpanded = (id) => {
  return expandedIds.value.includes(id);
};

const toggleRowExpand = (id) => {
  const idx = expandedIds.value.indexOf(id);
  if (idx > -1) {
    expandedIds.value.splice(idx, 1);
  } else {
    expandedIds.value.push(id);
  }
};

const toggleExpandAll = () => {
  if (allExpanded.value) {
    expandedIds.value = [];
    allExpanded.value = false;
  } else {
    expandedIds.value = rows.value.map((r) => r.id);
    allExpanded.value = true;
  }
};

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

const getVehicleDeptoNombre = (veh) => {
  if (!veh || typeof veh !== "object") return "";
  if (typeof veh.departamento === "string" && veh.departamento.trim()) {
    return veh.departamento;
  }
  if (veh.departamento?.nombre) return veh.departamento.nombre;
  const deptoId = veh.departamento_id || veh.departamento?.id;
  if (deptoId) {
    const found = (catalogs.value?.deptos_cargo || []).find(
      (d) => d && Number(d.id) === Number(deptoId)
    );
    if (found?.nombre) return found.nombre;
  }
  return "";
};

const filterVehiclesFn = (val, update) => {
  const baseList = onlyMyUnit.value
    ? assignedVehicles.value
    : catalogs.value.vehicles || [];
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
        getVehicleDeptoNombre(v).toLowerCase().includes(q)
    );
  });
};

const formatPorcentaje = (val) => {
  const num = Number(val || 0);
  if (isNaN(num)) return "0";
  return Number(num.toFixed(2)).toString();
};

const availableFilterDeptosCargo = computed(() => {
  const sucId = filterForm.value.suc_cargo_id;
  if (!sucId) return catalogs.value.deptos_cargo || [];
  const sucObj = (catalogs.value.sucursales_cargo || []).find(
    (s) => s && Number(s.id) === Number(sucId)
  );
  if (Array.isArray(sucObj?.deptos) && sucObj.deptos.length > 0) {
    return sucObj.deptos;
  }
  return (catalogs.value.deptos_cargo || []).filter(
    (d) => d && Number(d.sucursal_cargo_id) === Number(sucId)
  );
});

const onFilterSucursalChange = () => {
  if (filterForm.value.depto_cargo_id) {
    const valid = availableFilterDeptosCargo.value.some(
      (d) => Number(d.id) === Number(filterForm.value.depto_cargo_id)
    );
    if (!valid) {
      filterForm.value.depto_cargo_id = null;
    }
  }
  getRows(1);
};

const filterSucursalesCargoFn = (val, update) => {
  if (val === "") {
    update(() => {
      filteredSucursalesCargo.value = catalogs.value.sucursales_cargo || [];
    });
    return;
  }
  update(() => {
    const q = val.toLowerCase();
    filteredSucursalesCargo.value = (
      catalogs.value.sucursales_cargo || []
    ).filter(
      (s) =>
        (s.nombre && s.nombre.toLowerCase().includes(q)) ||
        (s.siglas && s.siglas.toLowerCase().includes(q))
    );
  });
};

const openCreate = () => {
  selectedRow.value = null;
  getForms();
  showAdd.value = true;
};

const openEdit = (item) => {
  selectedRow.value = item;
  getForms();
  showEdit.value = true;
};

const openDelete = (item) => {
  selectedRow.value = item;
  showDelete.value = true;
};

const openShow = (item) => {
  selectedRow.value = item;
  showShow.value = true;
};

const marcarDispersada = (item) => {
  selectedRow.value = item;
  showDispersar.value = true;
};

const submitDispersar = async () => {
  if (!selectedRow.value?.id) return;
  savingDispersar.value = true;
  try {
    const res = await sendRequest(
      "POST",
      null,
      `/api/gasolina/${selectedRow.value.id}/dispersada`
    );
    if (res) {
      showDispersar.value = false;
      getRows(current_page.value);
      getForms();
    }
  } catch (err) {
    console.error("Error al marcar como dispersada:", err);
  } finally {
    savingDispersar.value = false;
  }
};

const handleOrderAuthorized = (updatedOrden) => {
  if (updatedOrden && typeof updatedOrden === "object") {
    selectedRow.value = updatedOrden;
    selectedRows.value = selectedRows.value.filter(
      (r) => Number(r.id) !== Number(updatedOrden.id)
    );
  }
  showShow.value = false;
  getRows(current_page.value);
  getForms();
};

const enrichEmpleadosCatalog = async (empleadosList) => {
  if (!Array.isArray(empleadosList) || empleadosList.length === 0) return;
  const hasAnyPicture = empleadosList.some((e) => Boolean(e?.picture));
  const hasAnyDepto = empleadosList.some(
    (e) => Boolean(e?.departamento?.nombre || e?.departamento_id)
  );
  const hasAnySucursal = empleadosList.some(
    (e) => Boolean(e?.sucursal?.nombre || e?.sucursal_id)
  );
  if (hasAnyPicture && hasAnyDepto && hasAnySucursal) return;

  try {
    const empRes = await api.get("/api/cargo-a/empleados");
    const extraList = Array.isArray(empRes?.data)
      ? empRes.data
      : Array.isArray(empRes?.data?.data)
      ? empRes.data.data
      : [];
    if (extraList.length === 0) return;

    const extraMap = new Map(
      extraList
        .filter((e) => e && e.id !== undefined && e.id !== null)
        .map((e) => [Number(e.id), e])
    );

    catalogs.value.empleados = catalogs.value.empleados.map((emp) => {
      const extra = extraMap.get(Number(emp.id));
      if (!extra) return emp;
      return {
        ...emp,
        picture: emp.picture || extra.picture || null,
        departamento: emp.departamento || extra.departamento || null,
        departamento_id:
          emp.departamento_id ||
          extra.departamento_id ||
          extra.departamento?.id ||
          null,
        sucursal: emp.sucursal || extra.sucursal || null,
        sucursal_id:
          emp.sucursal_id || extra.sucursal_id || extra.sucursal?.id || null,
      };
    });
  } catch {
    // Si el endpoint no está disponible para este usuario, mantener el catálogo base
  }
};

const getForms = async () => {
  const res = await sendRequest("GET", null, "/api/gasolina/forms", "");
  if (res) {
    catalogs.value = {
      next_id: res.next_id || null,
      vehicles: res.vehicles || [],
      empleados: res.empleados || [],
      sucursales_cargo: res.sucursales_cargo || [],
      deptos_cargo: res.deptos_cargo || [],
      estatus: res.estatus || [],
    };
    if (res.status_counts) {
      statusCounts.value = {
        ...statusCounts.value,
        ...res.status_counts,
      };
    }
    filteredVehicles.value = onlyMyUnit.value
      ? assignedVehicles.value
      : catalogs.value.vehicles;
    filteredSucursalesCargo.value = catalogs.value.sucursales_cargo;
    enrichEmpleadosCatalog(catalogs.value.empleados);
  }
};

const isSolicitudCerrada = (row) => {
  const estatusNombre = (getOrdenEstatus(row)?.nombre || "")
    .trim()
    .toLowerCase();
  return estatusNombre === "dispersada" || estatusNombre === "no autorizado";
};

const parseFechaRequeridaTime = (fechaStr) => {
  if (!fechaStr) return null;
  const datePart = String(fechaStr).slice(0, 10);
  const parts = datePart.split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

const sortRowsForAutomaticas = (list) => {
  return [...list].sort((a, b) => {
    const aCerrada = isSolicitudCerrada(a);
    const bCerrada = isSolicitudCerrada(b);
    const aTime = parseFechaRequeridaTime(a?.fecha_requerida);
    const bTime = parseFechaRequeridaTime(b?.fecha_requerida);

    // Grupo 0: Pendientes con fecha_requerida (vencidas o próximas a vencer)
    // Grupo 1: Pendientes sin fecha_requerida
    // Grupo 2: Ya dispersadas o no autorizadas
    const aGroup = !aCerrada && aTime !== null ? 0 : !aCerrada ? 1 : 2;
    const bGroup = !bCerrada && bTime !== null ? 0 : !bCerrada ? 1 : 2;

    if (aGroup !== bGroup) {
      return aGroup - bGroup;
    }

    if (aGroup === 0) {
      if (aTime !== bTime) {
        return aTime - bTime;
      }
      return Number(b.id || 0) - Number(a.id || 0);
    }

    if (aTime !== null && bTime !== null && aTime !== bTime) {
      return bTime - aTime;
    }
    return Number(b.id || 0) - Number(a.id || 0);
  });
};

const getRows = async (page = 1) => {
  loading.value = true;
  try {
    const final = {
      ...filterForm.value,
      page,
    };
    const endpoint = onlyMyUnit.value
      ? "/api/gasolinas/auth"
      : "/api/gasolinas";
    const res = await sendRequest("POST", final, endpoint, "");
    if (res) {
      const rawData = res.data || [];
      rows.value = filterForm.value.is_automatica
        ? sortRowsForAutomaticas(rawData)
        : rawData;
      current_page.value = res.current_page || 1;
      next_page_url.value = res.next_page_url;
      prev_page_url.value = res.prev_page_url;
      last_page.value = res.last_page || 1;
      totalRegistros.value = res.total || rows.value.length;
      if (res.status_counts) {
        statusCounts.value = {
          ...statusCounts.value,
          ...res.status_counts,
        };
      }
      if (onlyMyUnit.value) {
        if (Array.isArray(res.assigned_vehicles)) {
          assignedVehicles.value = res.assigned_vehicles;
        } else if (res.assigned_vehicle) {
          assignedVehicles.value = [res.assigned_vehicle];
        } else {
          assignedVehicles.value = [];
        }
        assignedVehicle.value = assignedVehicles.value[0] || null;
      }
    }
  } finally {
    loading.value = false;
  }
};

const postRow = async () => {
  const add_valid = await add.value.validate();
  if (!add_valid) {
    if (!add.value?.blockedByChecklist) {
      dataIncomplete();
    }
    return;
  }
  saving.value = true;
  try {
    const final = add.value.formGasolina;
    const res = await sendRequest("POST", final, "/api/gasolina", "");
    if (res) {
      showAdd.value = false;
      activeTab.value = "manuales";
      filterForm.value.is_automatica = false;
      getRows(1);
      getForms();
    }
  } finally {
    saving.value = false;
  }
};

const putRow = async () => {
  const edit_valid = await edit.value.validate();
  if (!edit_valid) {
    if (!edit.value?.blockedByChecklist) {
      dataIncomplete();
    }
    return;
  }
  saving.value = true;
  try {
    const final = edit.value.formGasolina;
    const res = await sendRequest(
      "PUT",
      final,
      "/api/gasolina/" + selectedRow.value.id,
      ""
    );
    if (res) {
      showEdit.value = false;
      getRows(current_page.value);
      getForms();
    }
  } finally {
    saving.value = false;
  }
};

const deleteRow = async () => {
  await sendRequest(
    "DELETE",
    null,
    "/api/gasolina/" + selectedRow.value.id,
    ""
  );
  selectedRow.value = null;
  showDelete.value = false;
  getRows(current_page.value);
  getForms();
};

const formatKm = (val) => {
  if (val === null || val === undefined || val === "") return "N/A";
  const num = Number(val);
  if (isNaN(num)) return val;
  return `${num.toLocaleString("es-MX")} km`;
};

const formatFecha = (fechaStr) => {
  if (!fechaStr) return "Sin fecha";
  const str = String(fechaStr);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    const [y, m, d] = str.slice(0, 10).split("-");
    return `${d}/${m}/${y}`;
  }
  return date.formatDate(fechaStr, "DD/MM/YYYY");
};

watch(current_page, (newPage) => {
  getRows(newPage);
});

watch(
  () => route.path,
  () => {
    clearFilters();
  }
);

let timeout = null;

const onInputChange = () => {
  clearTimeout(timeout);
  timeout = setTimeout(() => {
    getRows(1);
  }, 600);
};

onMounted(() => {
  getRows();
  getForms();
});
</script>

<style scoped>
.font-mono {
  font-family: monospace;
}
.border-primary {
  border: 1px solid var(--q-primary);
}
</style>
