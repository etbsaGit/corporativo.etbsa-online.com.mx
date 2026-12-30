<template>
  <q-card flat bordered class="q-pa-none bg-grey-1">
    <!-- Encabezado de la Orden -->
    <q-card-section class="bg-primary text-white q-py-sm q-px-md">
      <div class="row items-center justify-between">
        <div class="row items-center q-gutter-x-sm">
          <q-avatar
            :icon="onlyGasolina ? 'local_gas_station' : 'receipt_long'"
            color="white"
            text-color="primary"
            size="40px"
          />
          <div>
            <div class="text-subtitle1 text-weight-bold row items-center q-gutter-x-sm">
              <span>
                {{
                  onlyGasolina
                    ? `Solicitud de Dispersión de Gasolina #${service?.id}`
                    : `Orden de Compra #${service?.id}`
                }}
              </span>
            </div>
            <div class="text-caption text-blue-1">
              Fecha:
              <strong>{{
                formatFecha(service?.fecha_elaboracion || service?.created_at)
              }}</strong>
              <template v-if="!onlyGasolina">
                <span v-if="service?.orden_compra || service?.id">
                  &bull; OC:
                  <strong>{{ service.orden_compra || service.id }}</strong>
                </span>
                <span v-if="service?.autorizacion_compras">
                  &bull; Aut. Compras:
                  <strong>{{ service.autorizacion_compras }}</strong>
                </span>
              </template>
              <template v-else-if="service?.estatus?.nombre">
                &bull; Estatus:
                <strong>{{ service.estatus.nombre }}</strong>
              </template>
            </div>
          </div>
        </div>
        <div class="row items-center q-gutter-x-sm">
          <q-btn
            v-if="!onlyGasolina && isAutorizado"
            unelevated
            dense
            color="white"
            text-color="purple-9"
            icon="print"
            label="Imprimir Orden"
            class="q-px-sm text-weight-bold"
            @click="printOrdenCompra"
            :loading="printing"
          >
            <q-tooltip>Imprimir formato oficial de Orden de Compra</q-tooltip>
          </q-btn>
          <q-btn
            v-if="!onlyGasolina && service?.cotizacion_url"
            unelevated
            dense
            color="white"
            text-color="negative"
            icon="picture_as_pdf"
            label="Ver Cotización"
            class="q-px-sm text-weight-bold"
            @click="openPdf(service.cotizacion_url)"
          >
            <q-tooltip>Abrir documento de cotización en PDF</q-tooltip>
          </q-btn>
          <div v-if="onlyGasolina" class="row items-center q-gutter-x-md">
            <div class="text-right">
              <div class="text-caption text-blue-1">Litros Solicitados</div>
              <div class="text-h6 text-weight-bolder text-amber-3">
                {{ service?.lts_solicitados ?? 0 }} L
              </div>
            </div>
            <div class="text-right">
              <div class="text-caption text-blue-1">Litros Autorizados</div>
              <div class="text-h6 text-weight-bolder text-white">
                {{
                  service?.lts_dispersados !== null &&
                  service?.lts_dispersados !== undefined
                    ? `${service.lts_dispersados} L`
                    : "Pendiente"
                }}
              </div>
            </div>
          </div>
          <div v-else class="text-right">
            <div class="text-caption text-blue-1">Total de la Orden</div>
            <div class="text-h6 text-weight-bolder text-white">
              {{
                isTotalPending ? "Pendiente" : formatCurrency(orderTotals.total)
              }}
            </div>
          </div>
        </div>
      </div>
    </q-card-section>

    <q-separator />

    <q-card-section class="q-pa-md">
      <!-- Banner para Estatus: A Corregir -->
      <q-banner
        v-if="!onlyGasolina && isACorregir"
        rounded
        class="bg-red-1 text-negative border-negative q-mb-md q-pa-sm"
      >
        <template v-slot:avatar>
          <q-icon name="warning" color="negative" size="26px" />
        </template>
        <div class="row items-center justify-between">
          <div>
            <div class="text-subtitle2 text-weight-bold text-negative">
              Esta solicitud de compra requiere correcciones (Estatus: A Corregir)
            </div>
            <div class="text-body2 text-grey-9 q-mt-xs" v-if="latestCorreccionComment">
              <strong>Observaciones de Coordinación de Compras:</strong>
              <div class="q-pa-xs bg-white rounded-borders border-grey q-mt-xs text-weight-medium">
                {{ latestCorreccionComment }}
              </div>
            </div>
            <div class="text-caption text-grey-7 q-mt-xs">
              Por favor edita la orden, corrige los conceptos o adjunta las cotizaciones requeridas y guárdala para enviarla a revisión.
            </div>
          </div>
          <q-btn
            unelevated
            dense
            color="negative"
            icon="edit"
            label="Editar Solicitud"
            class="q-px-sm text-weight-bold"
            @click="$emit('edit', props.service)"
          />
        </div>
      </q-banner>

      <!-- Banner Informativo: En Revisión (cuando el usuario no es quien revisa) -->
      <q-banner
        v-if="!onlyGasolina && isEnRevision && !canReview"
        rounded
        class="bg-amber-1 text-amber-10 border-warning q-mb-md q-pa-sm"
      >
        <template v-slot:avatar>
          <q-icon name="hourglass_top" color="amber-9" size="24px" />
        </template>
        <div>
          <div class="text-subtitle2 text-weight-bold">
            Orden de Compra en Revisión
          </div>
          <div class="text-caption text-grey-8">
            Esta solicitud se encuentra actualmente en revisión por la Coordinación de Compras. Una vez verificada, será enviada a la Dirección Administrativa para su autorización definitiva.
          </div>
        </div>
      </q-banner>

      <!-- Banner Informativo: Solicitado / Por Autorizar (cuando el usuario no es quien autoriza) -->
      <q-banner
        v-if="!onlyGasolina && isSolicitado && !canAuthorize"
        rounded
        class="bg-blue-1 text-primary border-primary q-mb-md q-pa-sm"
      >
        <template v-slot:avatar>
          <q-icon name="pending_actions" color="primary" size="24px" />
        </template>
        <div>
          <div class="text-subtitle2 text-weight-bold">
            Orden de Compra Pre-autorizada (Pendiente de Autorización Final)
          </div>
          <div class="text-caption text-grey-8">
            La orden fue revisada por la Coordinación de Compras y se encuentra en espera de autorización definitiva por la Dirección Administrativa.
          </div>
        </div>
      </q-banner>

      <!-- Datos de la Unidad y de la Orden -->
      <div class="row q-col-gutter-md q-mb-md">
        <!-- Tarjeta Unidad -->
        <div class="col-12 col-md-6">
          <q-card flat bordered class="full-height bg-white">
            <q-card-section
              class="q-py-xs q-px-md bg-grey-2 text-subtitle2 text-weight-bold text-primary flex items-center"
            >
              <q-icon
                :name="
                  service?.tipo_destino === 'bidon'
                    ? 'oil_barrel'
                    : 'directions_car'
                "
                class="q-mr-xs"
                size="18px"
              />
              {{
                service?.tipo_destino === "bidon"
                  ? "Datos del Bidón"
                  : "Datos de la Unidad"
              }}
            </q-card-section>
            <q-separator />
            <q-card-section
              v-if="service?.tipo_destino === 'bidon'"
              class="q-pa-sm"
            >
              <div class="row q-col-gutter-sm">
                <div class="col-6">
                  <div class="text-caption text-grey-7">Bidón</div>
                  <div class="text-body1 text-weight-bold text-amber-10">
                    {{ service?.bidon?.bidon || "Sin bidón" }}
                  </div>
                </div>
                <div class="col-6">
                  <div class="text-caption text-grey-7">Etiqueta</div>
                  <div class="text-body2 text-weight-bold text-primary">
                    {{ service?.bidon?.etiqueta || "-" }}
                  </div>
                </div>
                <div class="col-12">
                  <div class="text-caption text-grey-7">ID Edenred</div>
                  <div class="text-body2 text-weight-bold font-mono">
                    {{ service?.bidon?.edenred_id || "-" }}
                  </div>
                </div>
                <div class="col-6">
                  <div class="text-caption text-grey-7">Sucursal</div>
                  <div class="text-body2">
                    {{ service?.bidon?.sucursal?.nombre || "-" }}
                  </div>
                </div>
                <div class="col-6">
                  <div class="text-caption text-grey-7">Departamento</div>
                  <div class="text-body2">
                    {{ service?.bidon?.departamento?.nombre || "-" }}
                  </div>
                </div>
                <div
                  v-if="service?.bidon?.responsable?.nombreCompleto"
                  class="col-12"
                >
                  <div class="text-caption text-grey-7">Responsable</div>
                  <div class="text-body2">
                    {{ service.bidon.responsable.nombreCompleto }}
                  </div>
                </div>
              </div>
            </q-card-section>
            <q-card-section v-else class="q-pa-sm">
              <div class="row q-col-gutter-sm">
                <div class="col-6">
                  <div class="text-caption text-grey-7">Placas Actuales</div>
                  <div class="text-body1 text-weight-bold text-primary">
                    {{ service?.vehicle?.placas || "S/P" }}
                  </div>
                </div>
                <div class="col-6">
                  <div class="text-caption text-grey-7">
                    Unidad (Marca / Modelo / Tipo)
                  </div>
                  <div class="text-body2 text-weight-medium">
                    {{ getVehicleNombre(service?.vehicle) || "No definido" }}
                  </div>
                </div>
                <div class="col-12">
                  <div class="text-caption text-grey-7">Serie (VIN)</div>
                  <div class="text-body2 text-weight-bold font-mono">
                    {{ service?.vehicle?.serie || "Sin serie" }}
                  </div>
                </div>
                <div class="col-6">
                  <div class="text-caption text-grey-7">Sucursal Unidad</div>
                  <div class="text-body2">
                    {{ service?.vehicle?.sucursal?.nombre || "-" }}
                  </div>
                </div>
                <div class="col-6">
                  <div class="text-caption text-grey-7">
                    Departamento Unidad
                  </div>
                  <div class="text-body2">
                    {{ service?.vehicle?.departamento?.nombre || "-" }}
                  </div>
                </div>
                <div class="col-12 q-mt-xs">
                  <q-badge
                    :color="onlyGasolina ? 'amber-1' : 'indigo-1'"
                    :text-color="onlyGasolina ? 'amber-10' : 'indigo-9'"
                    class="q-px-sm q-py-xs"
                  >
                    <q-icon
                      :name="onlyGasolina ? 'local_gas_station' : 'analytics'"
                      size="14px"
                      class="q-mr-xs"
                    />
                    {{
                      onlyGasolina
                        ? "Historial de cargas de gasolina disponible abajo"
                        : "Historial de servicios de la unidad disponible abajo"
                    }}
                  </q-badge>
                </div>
              </div>
            </q-card-section>
          </q-card>
        </div>

        <!-- Tarjeta Datos Administrativos -->
        <div class="col-12 col-md-6">
          <q-card flat bordered class="full-height bg-white">
            <q-card-section
              class="q-py-xs q-px-md bg-grey-2 text-subtitle2 text-weight-bold text-primary flex items-center"
            >
              <q-icon name="business" class="q-mr-xs" size="18px" />
              Información Administrativa y Cargo
            </q-card-section>
            <q-separator />
            <q-card-section class="q-pa-sm">
              <div v-if="onlyGasolina" class="row q-col-gutter-sm">
                <div class="col-6">
                  <div class="text-caption text-grey-7">
                    Empleado Solicitante
                  </div>
                  <div class="text-body2 text-weight-bold text-dark">
                    {{
                      service?.solicitante?.nombreCompleto || "No registrado"
                    }}
                  </div>
                </div>
                <div class="col-6">
                  <div class="text-caption text-grey-7">Registrado Por</div>
                  <div class="text-body2">
                    {{
                      service?.registrador?.empleado?.nombreCompleto ||
                      service?.registrador?.name ||
                      "-"
                    }}
                  </div>
                </div>
                <div class="col-12 col-sm-6">
                  <div class="text-caption text-grey-7">Usuario Final</div>
                  <div class="text-body2 text-weight-bold text-primary">
                    {{
                      service?.usuario_final?.nombreCompleto ||
                      service?.usuarioFinal?.nombreCompleto ||
                      "No registrado"
                    }}
                  </div>
                </div>
                <div class="col-6 col-sm-3">
                  <div class="text-caption text-grey-7">OT</div>
                  <div class="text-body2 text-weight-medium">
                    {{ service?.ot || "-" }}
                  </div>
                </div>
                <div class="col-6 col-sm-3">
                  <div class="text-caption text-grey-7">N° Económico</div>
                  <div class="text-body2 text-weight-medium">
                    {{ service?.n_eco || "-" }}
                  </div>
                </div>
                <div
                  v-if="
                    Array.isArray(service?.cargos) && service.cargos.length > 0
                  "
                  class="col-12"
                >
                  <div class="text-caption text-grey-7 q-mb-xs">
                    Distribución de Cargos (Sucursal / Depto)
                  </div>
                  <div class="column q-gutter-y-xs">
                    <div
                      v-for="(cargo, cIdx) in service.cargos"
                      :key="cargo.id || cIdx"
                      class="row items-center justify-between bg-grey-1 q-px-sm q-py-xs rounded-borders"
                    >
                      <span class="text-body2">
                        {{
                          cargo.sucursal_cargo?.nombre ||
                          cargo.sucursalCargo?.nombre ||
                          "-"
                        }}
                        <template
                          v-if="
                            cargo.depto_cargo?.nombre ||
                            cargo.deptoCargo?.nombre
                          "
                        >
                          /
                          {{
                            cargo.depto_cargo?.nombre ||
                            cargo.deptoCargo?.nombre
                          }}
                        </template>
                      </span>
                      <q-badge color="primary" class="text-weight-bold">
                        {{ Number(Number(cargo.porcentaje || 0).toFixed(2)) }}%
                      </q-badge>
                    </div>
                  </div>
                </div>
                <template v-else>
                  <div class="col-6">
                    <div class="text-caption text-grey-7">Sucursal Cargo</div>
                    <div class="text-body2">
                      {{
                        service?.sucursal_cargo?.nombre ||
                        service?.sucursalCargo?.nombre ||
                        "-"
                      }}
                    </div>
                  </div>
                  <div class="col-6">
                    <div class="text-caption text-grey-7">
                      Departamento Cargo
                    </div>
                    <div class="text-body2">
                      {{
                        service?.departamento_cargo?.nombre ||
                        service?.departamentoCargo?.nombre ||
                        "-"
                      }}
                    </div>
                  </div>
                </template>
                <div class="col-6">
                  <div class="text-caption text-grey-7">
                    Fecha Requerida
                  </div>
                  <div
                    v-if="service?.fecha_requerida"
                    class="row items-center q-gutter-x-xs"
                  >
                    <span
                      class="text-body2 text-weight-bold"
                      :class="fechaRequeridaMeta?.textColor || 'text-primary'"
                    >
                      {{ formatFecha(service.fecha_requerida) }}
                    </span>
                    <q-badge
                      v-if="fechaRequeridaMeta"
                      :color="fechaRequeridaMeta.color"
                      class="text-weight-bold q-px-xs"
                    >
                      <q-icon
                        :name="fechaRequeridaMeta.badgeIcon"
                        size="12px"
                        class="q-mr-xs"
                      />
                      {{ fechaRequeridaMeta.label }}
                    </q-badge>
                  </div>
                  <div v-else class="text-body2">-</div>
                </div>
                <div class="col-6">
                  <div class="text-caption text-grey-7">Estatus Actual</div>
                  <div>
                    <q-badge
                      v-if="service?.estatus"
                      :style="
                        service.estatus?.color
                          ? { backgroundColor: service.estatus.color }
                          : null
                      "
                      :color="!service.estatus?.color ? 'primary' : null"
                      class="q-px-sm text-weight-bold"
                    >
                      {{ service.estatus.nombre }}
                    </q-badge>
                    <span v-else>-</span>
                  </div>
                </div>
                <div class="col-12" v-if="service?.recorrido_url">
                  <div class="text-caption text-grey-7">
                    Recorrido (Google Maps)
                  </div>
                  <q-btn
                    dense
                    outline
                    no-caps
                    color="primary"
                    icon="route"
                    label="Ver recorrido en Google Maps"
                    size="sm"
                    class="q-mt-xs"
                    type="a"
                    :href="service.recorrido_url"
                    target="_blank"
                  />
                </div>
              </div>
              <div v-else class="row q-col-gutter-sm">
                <div class="col-12">
                  <div class="text-caption text-grey-7">Proveedor / Taller</div>
                  <div class="text-body2 text-weight-bold text-dark">
                    {{ service?.proveedor?.razon_social || service?.proveedor?.nombre || "No especificado" }}
                  </div>
                </div>
                <div class="col-6">
                  <div class="text-caption text-grey-7">Aut. Compras</div>
                  <div class="text-body2 text-weight-medium">
                    {{ service?.autorizacion_compras || "-" }}
                  </div>
                </div>
                <div class="col-6">
                  <div class="text-caption text-grey-7">Factura</div>
                  <div class="text-body2 text-weight-medium">
                    {{ service?.factura || "Sin factura" }}
                  </div>
                </div>
                <div
                  v-if="
                    Array.isArray(service?.cargos) && service.cargos.length > 0
                  "
                  class="col-12"
                >
                  <div class="text-caption text-grey-7 q-mb-xs">
                    Distribución de Cargos (Sucursal / Depto)
                  </div>
                  <div class="column q-gutter-y-xs">
                    <div
                      v-for="(cargo, cIdx) in service.cargos"
                      :key="cargo.id || cIdx"
                      class="row items-center justify-between bg-grey-1 q-px-sm q-py-xs rounded-borders"
                    >
                      <span class="text-body2">
                        {{
                          cargo.sucursal_cargo?.nombre ||
                          cargo.sucursalCargo?.nombre ||
                          "-"
                        }}
                        <template
                          v-if="
                            cargo.depto_cargo?.nombre ||
                            cargo.deptoCargo?.nombre
                          "
                        >
                          /
                          {{
                            cargo.depto_cargo?.nombre ||
                            cargo.deptoCargo?.nombre
                          }}
                        </template>
                      </span>
                      <q-badge color="primary" class="text-weight-bold">
                        {{ Number(Number(cargo.porcentaje || 0).toFixed(2)) }}%
                      </q-badge>
                    </div>
                  </div>
                </div>
                <template v-else>
                  <div class="col-6">
                    <div class="text-caption text-grey-7">Sucursal Cargo</div>
                    <div class="text-body2">
                      {{
                        service?.sucursal_cargo?.nombre ||
                        service?.sucursalCargo?.nombre ||
                        "-"
                      }}
                    </div>
                  </div>
                  <div class="col-6">
                    <div class="text-caption text-grey-7">
                      Departamento Cargo
                    </div>
                    <div class="text-body2">
                      {{
                        service?.departamento_cargo?.nombre ||
                        service?.departamentoCargo?.nombre ||
                        "-"
                      }}
                    </div>
                  </div>
                </template>
                <div class="col-12">
                  <div class="text-caption text-grey-7">
                    Empleado Solicitante
                  </div>
                  <div class="text-body2">
                    {{
                      service?.solicitante?.nombreCompleto || "No registrado"
                    }}
                  </div>
                </div>
                <div class="col-12" v-if="service?.cotizacion_url">
                  <div class="text-caption text-grey-7">Cotización (PDF)</div>
                  <q-btn
                    dense
                    outline
                    color="negative"
                    icon="picture_as_pdf"
                    label="Ver Cotización (PDF)"
                    size="sm"
                    class="q-mt-xs"
                    @click="openPdf(service.cotizacion_url)"
                  />
                </div>
              </div>
            </q-card-section>
          </q-card>
        </div>
      </div>

      <!-- Desplegable: Modificaciones Pendientes por Aprobar (arriba del detalle de combustible) -->
      <q-card
        v-if="onlyGasolina && modificacionesPendientes.length > 0"
        flat
        bordered
        class="bg-white q-mb-md"
        style="border-color: #f57c00"
      >
        <q-expansion-item
          default-opened
          header-class="bg-amber-1 text-amber-10"
          expand-icon-class="text-amber-10"
        >
          <template v-slot:header>
            <q-item-section avatar>
              <q-avatar
                icon="published_with_changes"
                color="amber-9"
                text-color="white"
                size="30px"
              />
            </q-item-section>
            <q-item-section>
              <div
                class="text-subtitle2 text-weight-bold text-amber-10 flex items-center"
              >
                Modificaciones Pendientes por Aprobar (Ruta / Usuario Final)
                <q-badge color="amber-9" text-color="white" class="q-ml-sm">
                  {{ modificacionesPendientes.length }}
                </q-badge>
              </div>
            </q-item-section>
            <q-item-section side>
              <q-badge color="amber-9" text-color="white" class="text-weight-bold">
                Requiere autorización
              </q-badge>
            </q-item-section>
          </template>

          <q-separator />

          <q-markup-table flat dense separator="horizontal">
            <thead>
              <tr class="bg-grey-1 text-grey-8">
                <th class="text-left" style="width: 170px">Fecha / Solicitó</th>
                <th class="text-left" style="width: 120px">Campo</th>
                <th class="text-left">Valor Anterior → Valor Nuevo</th>
                <th class="text-left" style="width: 220px">Motivo</th>
                <th
                  v-if="canAuthorizeGasolina"
                  class="text-center"
                  style="width: 170px"
                >
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="mod in modificacionesPendientes" :key="mod.id">
                <td class="text-caption" style="white-space: normal">
                  <div class="font-mono text-grey-8">
                    {{ formatFechaHora(mod.created_at) }}
                  </div>
                  <div class="text-weight-medium text-dark">
                    {{
                      mod.solicitante?.nombreCompleto ||
                      `Empleado #${mod.solicitado_por}`
                    }}
                  </div>
                </td>
                <td>
                  <q-badge
                    :color="mod.campo === 'recorrido_url' ? 'primary' : 'indigo'"
                    class="q-px-sm text-weight-bold"
                  >
                    <q-icon
                      :name="mod.campo === 'recorrido_url' ? 'route' : 'person'"
                      size="12px"
                      class="q-mr-xs"
                    />
                    {{ mod.campo === "recorrido_url" ? "Ruta" : "Usuario Final" }}
                  </q-badge>
                </td>
                <td style="white-space: normal">
                  <div class="column q-gutter-y-xs text-caption">
                    <div>
                      <span class="text-grey-7">Anterior: </span>
                      <template v-if="mod.campo === 'recorrido_url'">
                        <a
                          v-if="mod.valor_antiguo"
                          :href="mod.valor_antiguo"
                          target="_blank"
                          class="text-grey-8"
                        >
                          Ver ruta anterior
                        </a>
                        <span v-else class="text-grey-5">Sin ruta</span>
                      </template>
                      <span v-else class="text-grey-8">
                        {{ mod.valor_antiguo_label || "Sin asignar" }}
                      </span>
                    </div>
                    <div>
                      <span class="text-grey-7">Nuevo: </span>
                      <template v-if="mod.campo === 'recorrido_url'">
                        <a
                          v-if="mod.valor_nuevo"
                          :href="mod.valor_nuevo"
                          target="_blank"
                          class="text-primary text-weight-bold"
                        >
                          Ver ruta nueva
                        </a>
                        <span v-else class="text-grey-5">-</span>
                      </template>
                      <strong v-else class="text-indigo-10">
                        {{ mod.valor_nuevo_label || mod.valor_nuevo }}
                      </strong>
                    </div>
                  </div>
                </td>
                <td class="text-caption" style="white-space: normal">
                  <span v-if="mod.comentarios" class="text-grey-9">
                    {{ mod.comentarios }}
                  </span>
                  <span v-else class="text-grey-5">-</span>
                </td>
                <td v-if="canAuthorizeGasolina" class="text-center">
                  <div class="row items-center justify-center q-gutter-xs no-wrap">
                    <q-btn
                      dense
                      unelevated
                      no-caps
                      size="sm"
                      color="positive"
                      icon="check"
                      label="Autorizar"
                      class="q-px-xs"
                      @click="openAuthModModal(mod, true)"
                    />
                    <q-btn
                      dense
                      outline
                      no-caps
                      size="sm"
                      color="negative"
                      icon="close"
                      label="Rechazar"
                      class="q-px-xs"
                      @click="openAuthModModal(mod, false)"
                    />
                  </div>
                </td>
              </tr>
            </tbody>
          </q-markup-table>
        </q-expansion-item>
      </q-card>

      <!-- Desplegable: Detalle de Dispersión de Gasolina (cuando onlyGasolina es true) -->
      <q-card v-if="onlyGasolina" flat bordered class="bg-white q-mb-md">
        <q-expansion-item
          default-opened
          header-class="bg-grey-2 text-primary"
          expand-icon-class="text-primary"
        >
          <template v-slot:header>
            <q-item-section avatar>
              <q-avatar
                icon="local_gas_station"
                color="amber-9"
                text-color="white"
                size="30px"
              />
            </q-item-section>
            <q-item-section>
              <div
                class="text-subtitle2 text-weight-bold text-primary flex items-center"
              >
                Detalle de la Solicitud de Combustible
              </div>
            </q-item-section>
            <q-item-section side>
              <div class="text-caption text-grey-8">
                KM Reportado:
                <strong class="text-orange-9">
                  {{
                    service?.km_evento
                      ? formatKm(service.km_evento)
                      : "No registrado"
                  }}
                </strong>
              </div>
            </q-item-section>
          </template>

          <q-separator />

          <q-markup-table flat dense separator="horizontal">
            <thead>
              <tr class="bg-grey-1 text-grey-8">
                <th class="text-left">Concepto</th>
                <th class="text-left">Fecha Requerida</th>
                <th class="text-center">Recorrido (Maps)</th>
                <th class="text-left">Notas / Observaciones</th>
                <th class="text-right">Kilometraje (KM)</th>
                <th class="text-center">Foto KM</th>
                <th class="text-center">Ticket</th>
                <th class="text-center">Litros Solicitados</th>
                <th class="text-center">Litros Autorizados / Dispersados</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="text-weight-bold text-primary">
                  Dispersión de gasolina
                </td>
                <td class="text-weight-bold text-primary">
                  <div
                    v-if="service?.fecha_requerida"
                    class="row items-center q-gutter-x-xs"
                  >
                    <span>{{ formatFecha(service.fecha_requerida) }}</span>
                    <q-badge
                      v-if="fechaRequeridaMeta"
                      :color="fechaRequeridaMeta.color"
                      class="text-weight-bold q-px-xs"
                    >
                      <q-icon
                        :name="fechaRequeridaMeta.badgeIcon"
                        size="12px"
                        class="q-mr-xs"
                      />
                      {{ fechaRequeridaMeta.label }}
                    </q-badge>
                  </div>
                  <span v-else>-</span>
                </td>
                <td class="text-center">
                  <q-btn
                    v-if="service?.recorrido_url"
                    dense
                    outline
                    no-caps
                    size="sm"
                    color="primary"
                    icon="map"
                    label="Abrir en Maps"
                    type="a"
                    :href="service.recorrido_url"
                    target="_blank"
                    class="q-px-sm"
                  />
                  <span v-else class="text-caption text-grey-6">-</span>
                </td>
                <td style="max-width: 360px; white-space: normal">
                  {{ service?.notas || "Sin observaciones" }}
                </td>
                <td class="text-right text-weight-bold text-orange-10">
                  {{
                    service?.km_evento ? formatKm(service.km_evento) : "No reg."
                  }}
                </td>
                <td class="text-center">
                  <q-btn
                    v-if="service?.foto_km_url"
                    dense
                    outline
                    no-caps
                    size="sm"
                    :color="
                      isPdfSource(service.foto_km_url) ? 'negative' : 'amber-10'
                    "
                    :icon="
                      isPdfSource(service.foto_km_url)
                        ? 'picture_as_pdf'
                        : 'photo_camera'
                    "
                    :label="
                      isPdfSource(service.foto_km_url)
                        ? 'Ver PDF KM'
                        : 'Ver foto KM'
                    "
                    class="q-px-sm"
                    @click="openEvidenciaPreview('foto_km')"
                  />
                  <span v-else class="text-caption text-grey-6">-</span>
                </td>
                <td class="text-center">
                  <q-btn
                    v-if="service?.ticket_url"
                    dense
                    outline
                    no-caps
                    size="sm"
                    color="teal"
                    :icon="
                      isPdfSource(service.ticket_url)
                        ? 'picture_as_pdf'
                        : 'receipt_long'
                    "
                    label="Ver ticket"
                    class="q-px-sm"
                    @click="openEvidenciaPreview('ticket')"
                  />
                  <span v-else class="text-caption text-grey-6">-</span>
                </td>
                <td class="text-center">
                  <q-badge
                    color="amber-10"
                    text-color="white"
                    class="q-px-sm q-py-xs text-weight-bold"
                  >
                    {{ service?.lts_solicitados ?? 0 }} Lts
                  </q-badge>
                </td>
                <td class="text-center">
                  <q-badge
                    v-if="
                      service?.lts_dispersados !== null &&
                      service?.lts_dispersados !== undefined
                    "
                    color="positive"
                    text-color="white"
                    class="q-px-sm q-py-xs text-weight-bold"
                  >
                    {{ service.lts_dispersados }} Lts
                  </q-badge>
                  <span v-else class="text-caption text-grey-6">Pendiente</span>
                </td>
              </tr>
            </tbody>
          </q-markup-table>

          <!-- Panel comparativo de Foto del Kilometraje vs KM Capturado -->
          <div
            v-if="service?.foto_km_url"
            class="q-pa-sm bg-amber-1 border-top row items-center justify-between q-col-gutter-sm"
          >
            <div class="col-12 col-md-5">
              <div class="row items-center q-gutter-x-sm">
                <q-icon name="photo_camera" color="amber-10" size="26px" />
                <div>
                  <div class="text-subtitle2 text-weight-bold text-grey-9">
                    Verificación de Kilometraje Real
                  </div>
                  <div class="text-caption text-grey-8">
                    Compara la fotografía del odómetro con el KM capturado:
                  </div>
                </div>
              </div>
              <div class="q-mt-xs">
                <q-badge
                  color="orange-10"
                  text-color="white"
                  class="text-subtitle2 text-weight-bolder q-px-md q-py-xs"
                >
                  <q-icon name="speed" size="16px" class="q-mr-xs" />
                  KM Capturado:
                  {{
                    service?.km_evento ? formatKm(service.km_evento) : "No reg."
                  }}
                </q-badge>
              </div>
            </div>
            <div class="col-12 col-md-7 flex justify-end">
              <div
                class="bg-white q-pa-xs rounded-borders border-amber row items-center q-gutter-x-sm"
              >
                <div
                  v-if="isPdfSource(service.foto_km_url)"
                  class="flex flex-center column bg-red-1 text-negative rounded-borders cursor-pointer shadow-1 q-pa-xs"
                  style="width: 140px; height: 90px"
                  @click="openEvidenciaPreview('foto_km')"
                >
                  <q-icon name="picture_as_pdf" size="36px" />
                  <span class="text-caption text-weight-bold">
                    Evidencia PDF
                  </span>
                </div>
                <q-img
                  v-else
                  :src="service.foto_km_url"
                  style="width: 140px; height: 90px"
                  fit="cover"
                  class="rounded-borders cursor-pointer shadow-1"
                  @click="openEvidenciaPreview('foto_km')"
                />
              </div>
            </div>
          </div>

          <!-- Panel de Evidencia del Ticket de Carga -->
          <div
            v-if="service?.ticket_url"
            class="q-pa-sm bg-teal-1 border-top row items-center justify-between q-col-gutter-sm"
          >
            <div class="col-12 col-md-5">
              <div class="row items-center q-gutter-x-sm">
                <q-icon name="receipt_long" color="teal-9" size="26px" />
                <div>
                  <div class="text-subtitle2 text-weight-bold text-grey-9">
                    Evidencia del Ticket de Carga
                  </div>
                  <div class="text-caption text-grey-8">
                    Comprobante de carga de combustible adjunto:
                  </div>
                </div>
              </div>
            </div>
            <div class="col-12 col-md-7 flex justify-end">
              <div
                class="bg-white q-pa-xs rounded-borders row items-center q-gutter-x-sm"
                style="border: 1px solid #009688"
              >
                <div
                  v-if="isPdfSource(service.ticket_url)"
                  class="flex flex-center column bg-teal-1 text-teal-9 rounded-borders cursor-pointer shadow-1 q-pa-xs"
                  style="width: 140px; height: 90px"
                  @click="openEvidenciaPreview('ticket')"
                >
                  <q-icon name="picture_as_pdf" size="36px" />
                  <span class="text-caption text-weight-bold">
                    Ticket PDF
                  </span>
                </div>
                <q-img
                  v-else
                  :src="service.ticket_url"
                  style="width: 140px; height: 90px"
                  fit="cover"
                  class="rounded-borders cursor-pointer shadow-1"
                  @click="openEvidenciaPreview('ticket')"
                />
              </div>
            </div>
          </div>
        </q-expansion-item>
      </q-card>

      <!-- Desplegable: Servicios Realizados en la Orden -->
      <q-card v-else flat bordered class="bg-white q-mb-md">
        <q-expansion-item
          default-opened
          header-class="bg-grey-2 text-primary"
          expand-icon-class="text-primary"
        >
          <template v-slot:header>
            <q-item-section avatar>
              <q-avatar
                icon="handyman"
                color="primary"
                text-color="white"
                size="30px"
              />
            </q-item-section>
            <q-item-section>
              <div
                class="text-subtitle2 text-weight-bold text-primary flex items-center"
              >
                Desglose de Conceptos de la Orden
                <q-badge color="primary" class="q-ml-sm">
                  {{ conceptosAgrupados.length }}
                </q-badge>
                <span class="text-caption text-grey-7 q-ml-sm">
                  ({{ detallesList.length }} cotizaciones registradas)
                </span>
              </div>
            </q-item-section>
            <q-item-section side>
              <div class="text-caption text-grey-8">
                Total:
                <strong
                  :class="isTotalPending ? 'text-orange-9' : 'text-positive'"
                >
                  {{
                    isTotalPending
                      ? "Pendiente"
                      : formatCurrency(orderTotals.total)
                  }}
                </strong>
              </div>
            </q-item-section>
          </template>

          <q-separator />

          <!-- Lista de Conceptos con sus Cotizaciones Desglosables -->
          <div class="q-pa-sm q-gutter-y-sm">
            <q-card
              v-for="(concepto, cIdx) in conceptosAgrupados"
              :key="concepto.key"
              flat
              bordered
              class="border-concept bg-white"
            >
              <q-expansion-item
                default-opened
                header-class="bg-blue-grey-1 text-blue-grey-9 q-py-xs"
                expand-icon-class="text-blue-grey-9"
              >
                <template v-slot:header>
                  <q-item-section avatar>
                    <q-badge color="primary" class="text-weight-bold q-px-sm">
                      Concepto #{{ cIdx + 1 }}
                    </q-badge>
                  </q-item-section>

                  <q-item-section>
                    <div class="row items-center q-gutter-x-xs wrap">
                      <q-badge
                        :color="getTipoColor(concepto.tipo_servicio?.nombre)"
                        class="q-px-sm"
                      >
                        {{ concepto.tipo_servicio?.nombre || "General" }}
                      </q-badge>
                      <span
                        class="text-subtitle2 text-weight-bold text-primary q-ml-xs"
                      >
                        {{ concepto.servicio?.nombre || "Servicio" }}
                      </span>
                      <q-badge
                        v-if="
                          concepto.llanta_anchura ||
                          concepto.llanta_altura ||
                          concepto.llanta_rin
                        "
                        color="indigo-7"
                        outline
                        class="q-ml-xs"
                      >
                        <q-icon
                          name="tire_repair"
                          size="14px"
                          class="q-mr-xs"
                        />
                        {{ concepto.llanta_anchura || "-" }}/{{
                          concepto.llanta_altura || "-"
                        }}
                        R{{ concepto.llanta_rin || "-" }}
                      </q-badge>
                    </div>
                    <div class="text-caption text-grey-8 q-mt-xs">
                      <strong>Descripción:</strong>
                      {{ concepto.descripcion || "Sin descripción" }}
                      <span
                        v-if="concepto.km_evento"
                        class="q-ml-sm text-grey-7"
                      >
                        &bull; <strong>KM:</strong>
                        {{ formatKm(concepto.km_evento) }}
                      </span>
                    </div>
                  </q-item-section>

                  <q-item-section side>
                    <div class="row items-center q-gutter-x-xs">
                      <template v-if="canAuthorize">
                        <q-badge
                          v-if="selectedQuotes[concepto.key]"
                          color="positive"
                          class="q-px-sm text-weight-bold"
                        >
                          <q-icon
                            name="check_circle"
                            size="14px"
                            class="q-mr-xs"
                          />
                          Cotización seleccionada
                        </q-badge>
                        <q-badge
                          v-else
                          color="orange-9"
                          outline
                          class="q-px-sm text-weight-medium"
                        >
                          <q-icon name="warning" size="14px" class="q-mr-xs" />
                          Sin selección (Se descartará)
                        </q-badge>

                        <q-btn
                          v-if="selectedQuotes[concepto.key]"
                          flat
                          dense
                          round
                          size="xs"
                          color="negative"
                          icon="close"
                          @click.stop="selectedQuotes[concepto.key] = null"
                        >
                          <q-tooltip
                            >Deseleccionar / Omitir este concepto de la
                            orden</q-tooltip
                          >
                        </q-btn>
                      </template>
                      <q-badge color="teal-8" class="q-px-sm text-weight-bold">
                        {{ concepto.cotizaciones.length }}
                        {{
                          concepto.cotizaciones.length === 1
                            ? "cotización"
                            : "cotizaciones"
                        }}
                      </q-badge>
                    </div>
                  </q-item-section>
                </template>

                <q-separator />

                <q-markup-table flat dense separator="horizontal">
                  <thead>
                    <tr class="bg-grey-2 text-grey-8 text-caption">
                      <th
                        v-if="canAuthorize"
                        class="text-center"
                        style="width: 80px"
                      >
                        Elegir
                      </th>
                      <th class="text-center" style="width: 130px">
                        Cotización
                      </th>
                      <th class="text-left">Proveedor / Taller</th>
                      <th class="text-center" style="width: 120px">
                        Válido hasta
                      </th>
                      <th class="text-center">Cant.</th>
                      <th class="text-right">P. Unitario</th>
                      <th class="text-right">Subtotal</th>
                      <th class="text-right">IVA</th>
                      <th class="text-right">Total</th>
                      <th class="text-center" style="width: 120px">
                        Archivo Cotización
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr
                      v-for="(cot, qIdx) in concepto.cotizaciones"
                      :key="cot.id || qIdx"
                      :class="
                        canAuthorize && selectedQuotes[concepto.key] === cot.id
                          ? 'selected-quote-row'
                          : ''
                      "
                      :style="canAuthorize ? 'cursor: pointer;' : ''"
                      @click="
                        canAuthorize
                          ? selectQuoteForConcept(concepto.key, cot.id)
                          : null
                      "
                    >
                      <td
                        v-if="canAuthorize"
                        class="text-center"
                        @click.stop="selectQuoteForConcept(concepto.key, cot.id)"
                      >
                        <q-radio
                          :model-value="selectedQuotes[concepto.key]"
                          :val="cot.id"
                          color="positive"
                          size="sm"
                          @click.stop.prevent="
                            selectQuoteForConcept(concepto.key, cot.id)
                          "
                        />
                      </td>
                      <td class="text-center">
                        <q-badge
                          :color="
                            canAuthorize &&
                            selectedQuotes[concepto.key] === cot.id
                              ? 'positive'
                              : 'teal-8'
                          "
                          :outline="
                            !canAuthorize ||
                            selectedQuotes[concepto.key] !== cot.id
                          "
                          class="text-weight-bold q-px-sm"
                        >
                          <q-icon
                            v-if="
                              canAuthorize &&
                              selectedQuotes[concepto.key] === cot.id
                            "
                            name="check"
                            size="14px"
                            class="q-mr-xs"
                          />
                          Cotización #{{ qIdx + 1 }}
                        </q-badge>
                      </td>
                      <td class="text-left text-weight-medium">
                        <div class="row items-center q-gutter-x-xs">
                          <q-icon
                            name="storefront"
                            color="primary"
                            size="16px"
                          />
                          <span>{{
                            cot.proveedor?.razon_social ||
                            cot.proveedor?.nombre ||
                            props.service?.proveedor?.razon_social ||
                            props.service?.proveedor?.nombre ||
                            "-"
                          }}</span>
                        </div>
                        <div
                          v-if="
                            cot.forma_pago ||
                            cot.formaPago ||
                            cot.metodo_pago ||
                            cot.metodoPago ||
                            cot.uso_cfdi ||
                            cot.usoCfdi
                          "
                          class="row items-center q-gutter-x-xs q-mt-xs wrap"
                        >
                          <q-badge
                            v-if="cot.formaPago || cot.forma_pago"
                            color="blue-grey-1"
                            text-color="blue-grey-9"
                            class="text-caption text-weight-normal border-grey"
                          >
                            <q-icon
                              name="payments"
                              size="12px"
                              class="q-mr-xs"
                            />
                            {{ (cot.formaPago || cot.forma_pago).clave }} -
                            {{ (cot.formaPago || cot.forma_pago).nombre }}
                          </q-badge>
                          <q-badge
                            v-if="cot.metodoPago || cot.metodo_pago"
                            color="blue-grey-1"
                            text-color="blue-grey-9"
                            class="text-caption text-weight-normal border-grey"
                          >
                            <q-icon
                              name="credit_card"
                              size="12px"
                              class="q-mr-xs"
                            />
                            {{ (cot.metodoPago || cot.metodo_pago).clave }}
                          </q-badge>
                          <q-badge
                            v-if="cot.usoCfdi || cot.uso_cfdi"
                            color="blue-grey-1"
                            text-color="blue-grey-9"
                            class="text-caption text-weight-normal border-grey"
                          >
                            <q-icon
                              name="receipt_long"
                              size="12px"
                              class="q-mr-xs"
                            />
                            {{ (cot.usoCfdi || cot.uso_cfdi).clave }}
                          </q-badge>
                        </div>
                      </td>
                      <td class="text-center">
                        <template v-if="cot.valido_hasta">
                          <template v-if="isCotizacionVigente(cot.valido_hasta)">
                            <q-badge
                              color="teal-8"
                              outline
                              class="text-weight-bold q-px-sm q-py-xs"
                            >
                              <q-icon
                                name="event_available"
                                size="13px"
                                class="q-mr-xs"
                                color="teal-8"
                              />
                              {{ formatFecha(cot.valido_hasta) }}
                            </q-badge>
                          </template>
                          <template v-else>
                            <q-badge
                              color="negative"
                              text-color="white"
                              class="text-weight-bolder q-px-sm q-py-xs shadow-1"
                            >
                              <q-icon
                                name="warning"
                                size="13px"
                                class="q-mr-xs"
                              />
                              CADUCADA
                            </q-badge>
                            <div
                              class="text-caption text-negative text-weight-bold q-mt-xs font-mono"
                              style="font-size: 11px"
                            >
                              Venció: {{ formatFecha(cot.valido_hasta) }}
                            </div>
                          </template>
                        </template>
                        <span v-else class="text-caption text-grey-5">-</span>
                      </td>
                      <td class="text-center font-mono">
                        {{ cot.cantidad || 1 }}
                      </td>
                      <td class="text-right">
                        {{
                          cot.precio_unitario
                            ? formatCurrency(cot.precio_unitario)
                            : "-"
                        }}
                      </td>
                      <td class="text-right font-mono">
                        {{ formatCurrency(cot.subtotal) }}
                      </td>
                      <td class="text-right font-mono">
                        {{ formatCurrency(cot.iva) }}
                      </td>
                      <td
                        class="text-right font-mono text-weight-bold text-positive text-subtitle2"
                      >
                        {{ formatCurrency(cot.total) }}
                      </td>
                      <td class="text-center" @click.stop>
                        <q-btn
                          v-if="
                            cot.cotizacion_url || props.service?.cotizacion_url
                          "
                          unelevated
                          dense
                          size="sm"
                          color="red-8"
                          icon="picture_as_pdf"
                          label="Ver PDF"
                          class="q-px-xs"
                          @click="
                            openPdf(
                              cot.cotizacion_url ||
                                props.service?.cotizacion_url
                            )
                          "
                        >
                          <q-tooltip>Abrir cotización PDF</q-tooltip>
                        </q-btn>
                        <span v-else class="text-caption text-grey-5">-</span>
                      </td>
                    </tr>
                  </tbody>
                </q-markup-table>
              </q-expansion-item>
            </q-card>
          </div>

          <!-- Pie con resumen total de la orden -->
          <div
            class="q-px-md q-py-sm bg-grey-1 row items-center justify-between border-top"
          >
            <div class="text-caption text-grey-7">
              Total de conceptos:
              <strong>{{ conceptosAgrupados.length }}</strong> &bull; Total de
              cotizaciones: <strong>{{ detallesList.length }}</strong>
              <template v-if="isSelectingQuotes">
                &bull; Conceptos seleccionados para autorizar:
                <strong class="text-positive">{{
                  selectedQuotesList.length
                }}</strong>
              </template>
            </div>
            <div class="row q-gutter-x-md items-center">
              <span class="text-caption text-grey-8">
                {{
                  isSelectingQuotes
                    ? "Total Autorizado Seleccionado:"
                    : "Total de la Orden:"
                }}
              </span>
              <span
                class="text-subtitle1 text-weight-bolder"
                :class="
                  isSelectingQuotes &&
                  selectedQuotesList.length > 0
                    ? 'text-positive'
                    : isTotalPending
                    ? 'text-orange-9'
                    : 'text-positive'
                "
              >
                {{
                  isSelectingQuotes
                    ? selectedQuotesList.length > 0
                      ? formatCurrency(selectedQuotesTotals.total)
                      : "Pendiente de selección"
                    : isTotalPending
                    ? "Pendiente"
                    : formatCurrency(orderTotals.total)
                }}
              </span>
            </div>
          </div>
        </q-expansion-item>
      </q-card>

      <!-- SECCIÓN: Revisión por Coordinación de Compras (Paso Intermedio) -->
      <q-card
        flat
        bordered
        class="bg-white q-mt-md shadow-1"
        v-if="!onlyGasolina && canReview"
      >
        <q-card-section
          class="q-py-xs q-px-md flex items-center justify-between"
          :class="
            revisionForm.accion === 'autorizar_final'
              ? 'bg-green-1'
              : revisionForm.accion === 'aprobar'
              ? 'bg-amber-1'
              : revisionForm.accion === 'corregir'
              ? 'bg-orange-1'
              : 'bg-red-1'
          "
        >
          <div class="row items-center q-gutter-x-sm">
            <q-avatar
              :icon="
                revisionForm.accion === 'autorizar_final'
                  ? 'verified'
                  : revisionForm.accion === 'aprobar'
                  ? 'thumb_up'
                  : revisionForm.accion === 'corregir'
                  ? 'edit_note'
                  : 'cancel'
              "
              :color="
                revisionForm.accion === 'autorizar_final'
                  ? 'positive'
                  : revisionForm.accion === 'aprobar'
                  ? 'amber-9'
                  : revisionForm.accion === 'corregir'
                  ? 'deep-orange'
                  : 'negative'
              "
              text-color="white"
              size="28px"
            />
            <div
              class="text-subtitle2 text-weight-bold"
              :class="
                revisionForm.accion === 'autorizar_final'
                  ? 'text-positive'
                  : revisionForm.accion === 'aprobar'
                  ? 'text-amber-10'
                  : revisionForm.accion === 'corregir'
                  ? 'text-deep-orange-10'
                  : 'text-negative'
              "
            >
              Revisión de Orden de Compra (Coordinación de Compras)
            </div>
          </div>
          <q-badge
            :color="
              revisionForm.accion === 'autorizar_final'
                ? 'positive'
                : revisionForm.accion === 'aprobar'
                ? 'amber-9'
                : revisionForm.accion === 'corregir'
                ? 'deep-orange'
                : 'negative'
            "
            class="text-weight-bold q-px-sm"
          >
            {{
              revisionForm.accion === 'autorizar_final'
                ? 'AUTORIZACIÓN FINAL'
                : revisionForm.accion === 'aprobar'
                ? 'PRE-AUTORIZAR'
                : revisionForm.accion === 'corregir'
                ? 'A CORREGIR'
                : 'RECHAZAR'
            }}
          </q-badge>
        </q-card-section>

        <q-separator />

        <q-card-section class="q-pa-md">
          <q-form ref="revisionFormRef" @submit.prevent="submitRevision">
            <div class="row q-col-gutter-md items-center">
              <!-- Selección de Acción de Revisión -->
              <div class="col-12 col-md-5">
                <div class="q-pa-sm rounded-borders bg-grey-1 border-grey">
                  <div class="text-caption text-grey-8 text-weight-medium q-mb-xs">
                    Decisión de Revisión *
                  </div>
                  <div class="q-gutter-y-xs">
                    <q-radio
                      dense
                      v-model="revisionForm.accion"
                      val="aprobar"
                      label="Pre-autorizar"
                      color="amber-9"
                    />
                    <q-radio
                      dense
                      v-model="revisionForm.accion"
                      val="corregir"
                      label="Corregir (comentarios obligatorios)"
                      color="deep-orange"
                    />
                    <q-radio
                      dense
                      v-model="revisionForm.accion"
                      val="rechazar"
                      label="Rechazar (comentarios obligatorios)"
                      color="negative"
                    />
                    <q-radio
                      dense
                      v-model="revisionForm.accion"
                      val="autorizar_final"
                      label="Autorización final (1 o ninguna cotización por concepto)"
                      color="positive"
                    />
                  </div>
                  <div class="text-caption text-grey-6 q-mt-xs">
                    {{
                      revisionForm.accion === 'autorizar_final'
                        ? 'Autoriza directamente la orden de compra seleccionando como máximo una cotización o ninguna por concepto. Las cotizaciones no elegidas se descartarán.'
                        : revisionForm.accion === 'aprobar'
                        ? 'Al pre-autorizar, la orden pasará a estatus "Solicitado" y se notificará al Director Administrativo para su autorización definitiva.'
                        : revisionForm.accion === 'corregir'
                        ? 'Al mandar a corregir, pasará a estatus "A Corregir", se notificará al solicitante y es obligatorio ingresar el motivo.'
                        : 'Al rechazar, la orden pasará a estatus "No Autorizado", se notificará al solicitante y es obligatorio ingresar el motivo.'
                    }}
                  </div>
                </div>
              </div>

              <!-- TextInput para comentarios u observaciones -->
              <div class="col-12 col-md-7">
                <q-input
                  v-model="revisionForm.comentarios"
                  type="textarea"
                  rows="3"
                  autogrow
                  outlined
                  dense
                  bg-color="white"
                  :label="
                    revisionForm.accion === 'autorizar_final'
                      ? 'Notas u observaciones de autorización final (Opcional)'
                      : revisionForm.accion === 'aprobar'
                      ? 'Notas u observaciones de pre-autorización (Opcional)'
                      : 'Observaciones / Motivo obligatorio *'
                  "
                  :placeholder="
                    revisionForm.accion === 'autorizar_final'
                      ? 'Observaciones de autorización final...'
                      : revisionForm.accion === 'aprobar'
                      ? 'Notas para la Dirección Administrativa...'
                      : 'Explique detalladamente qué debe corregir el solicitante o el motivo de rechazo...'
                  "
                  :rules="[
                    (val) =>
                      revisionForm.accion === 'aprobar' ||
                      revisionForm.accion === 'autorizar_final' ||
                      (val && String(val).trim().length > 0) ||
                      'El motivo es obligatorio para mandar a corregir o rechazar la orden',
                  ]"
                  lazy-rules
                >
                  <template v-slot:prepend>
                    <q-icon
                      name="comment"
                      :color="
                        revisionForm.accion === 'autorizar_final'
                          ? 'positive'
                          : revisionForm.accion === 'aprobar'
                          ? 'amber-9'
                          : revisionForm.accion === 'corregir'
                          ? 'deep-orange'
                          : 'negative'
                      "
                    />
                  </template>
                </q-input>
              </div>

              <!-- Banner informativo de cotizaciones seleccionadas para autorización final -->
              <div
                v-if="revisionForm.accion === 'autorizar_final'"
                class="col-12"
              >
                <q-banner
                  rounded
                  dense
                  :class="
                    selectedQuotesList.length > 0
                      ? 'bg-green-1 text-green-10 border-positive'
                      : 'bg-orange-1 text-orange-10 border-orange'
                  "
                  class="q-pa-sm"
                >
                  <template v-slot:avatar>
                    <q-icon
                      :name="
                        selectedQuotesList.length > 0
                          ? 'check_circle'
                          : 'warning'
                      "
                      :color="
                        selectedQuotesList.length > 0 ? 'positive' : 'warning'
                      "
                      size="20px"
                    />
                  </template>
                  <div class="row items-center justify-between">
                    <div>
                      <strong
                        >{{ selectedQuotesList.length }} de
                        {{ conceptosAgrupados.length }} conceptos
                        seleccionados</strong
                      >
                      para autorizar.
                      <span
                        v-if="selectedQuotesList.length === 0"
                        class="text-weight-bold"
                      >
                        (Debes seleccionar al menos una cotización en los
                        conceptos de arriba; máximo 1 o ninguna por concepto).
                      </span>
                      <span v-else class="text-caption text-grey-8 q-ml-sm">
                        Total a autorizar:
                        <strong>{{
                          formatCurrency(selectedQuotesTotals.total)
                        }}</strong>
                        &bull; Las cotizaciones no elegidas se eliminarán.
                      </span>
                      <div
                        v-if="hasCaducadasSelected"
                        class="text-negative text-weight-bolder q-mt-xs row items-center"
                      >
                        <q-icon name="warning" size="18px" class="q-mr-xs text-negative" />
                        ADVERTENCIA: Una o más cotizaciones seleccionadas se encuentran CADUCADAS.
                      </div>
                    </div>
                  </div>
                </q-banner>
              </div>

              <!-- Botones de Acción -->
              <div class="col-12 row items-center justify-between">
                <q-btn
                  flat
                  dense
                  color="primary"
                  icon="edit"
                  label="Editar Orden antes de resolver"
                  @click="$emit('edit', props.service)"
                >
                  <q-tooltip>Abrir formulario de edición para ajustar conceptos o datos</q-tooltip>
                </q-btn>

                <q-btn
                  unelevated
                  :color="
                    revisionForm.accion === 'autorizar_final'
                      ? 'positive'
                      : revisionForm.accion === 'aprobar'
                      ? 'amber-9'
                      : revisionForm.accion === 'corregir'
                      ? 'deep-orange'
                      : 'negative'
                  "
                  :icon="
                    revisionForm.accion === 'autorizar_final'
                      ? 'check_circle'
                      : revisionForm.accion === 'aprobar'
                      ? 'verified'
                      : revisionForm.accion === 'corregir'
                      ? 'send'
                      : 'cancel'
                  "
                  :label="
                    revisionForm.accion === 'autorizar_final'
                      ? 'Confirmar Autorización Final'
                      : revisionForm.accion === 'aprobar'
                      ? 'Pre-autorizar y Enviar a Director'
                      : revisionForm.accion === 'corregir'
                      ? 'Enviar Solicitud a Corregir'
                      : 'Rechazar Orden en Revisión'
                  "
                  :loading="submittingRevision || submittingAuth"
                  type="submit"
                  class="q-px-md text-weight-bold"
                />
              </div>
            </div>
          </q-form>
        </q-card-section>
      </q-card>

      <!-- SECCIÓN: Autorización de la Orden de Compra / Dispersión de Gasolina -->
      <q-card
        flat
        bordered
        class="bg-white q-mb-md shadow-1"
        v-if="canShowDirectorAuth"
      >
        <q-card-section
          class="q-py-xs q-px-md flex items-center justify-between"
          :class="autorizacionForm.autorizado ? 'bg-green-1' : 'bg-red-1'"
        >
          <div class="row items-center q-gutter-x-sm">
            <q-avatar
              :icon="autorizacionForm.autorizado ? 'verified' : 'gpp_bad'"
              :color="autorizacionForm.autorizado ? 'positive' : 'negative'"
              text-color="white"
              size="28px"
            />
            <div
              class="text-subtitle2 text-weight-bold"
              :class="
                autorizacionForm.autorizado ? 'text-positive' : 'text-negative'
              "
            >
              {{
                onlyGasolina
                  ? "Autorización de Dispersión de Gasolina"
                  : "Autorización de la Orden de Compra"
              }}
            </div>
          </div>
          <q-badge
            :color="autorizacionForm.autorizado ? 'positive' : 'negative'"
            class="text-weight-bold q-px-sm"
          >
            {{ autorizacionForm.autorizado ? "AUTORIZAR" : "NO AUTORIZAR" }}
          </q-badge>
        </q-card-section>

        <q-separator />

        <q-card-section class="q-pa-md">
          <q-form ref="autorizarFormRef" @submit.prevent="submitAutorizacion">
            <div class="row q-col-gutter-md items-center">
              <!-- Switch de Autorización (Verdadero o Falso) -->
              <div
                class="col-12"
                :class="
                  onlyGasolina && autorizacionForm.autorizado
                    ? 'col-md-4'
                    : 'col-md-5'
                "
              >
                <div class="q-pa-sm rounded-borders bg-grey-1 border-grey">
                  <div
                    class="text-caption text-grey-8 text-weight-medium q-mb-xs"
                  >
                    Decisión de Autorización *
                  </div>
                  <q-toggle
                    v-model="autorizacionForm.autorizado"
                    :label="
                      autorizacionForm.autorizado
                        ? onlyGasolina
                          ? 'Autorizar dispersión'
                          : 'Autorizar compra'
                        : onlyGasolina
                        ? 'No autorizar dispersión'
                        : 'No autorizar compra'
                    "
                    :color="
                      autorizacionForm.autorizado ? 'positive' : 'negative'
                    "
                    keep-color
                    class="text-weight-bold"
                  />
                  <div class="text-caption text-grey-6 q-mt-xs">
                    {{
                      autorizacionForm.autorizado
                        ? onlyGasolina
                          ? 'Al autorizar, la solicitud pasará a estatus "Por dispersar".'
                          : 'Al marcar como verdadero, la orden pasará a estatus "Autorizado".'
                        : 'Al marcar como falso, la orden pasará a estatus "No Autorizado" y es obligatorio indicar los motivos o comentarios.'
                    }}
                  </div>
                </div>
              </div>

              <!-- Input para Litros Autorizados / Dispersados (solo Gasolina cuando autoriza) -->
              <div
                v-if="onlyGasolina && autorizacionForm.autorizado"
                class="col-12 col-md-3"
              >
                <q-input
                  v-model.number="autorizacionForm.lts_dispersados"
                  type="number"
                  min="1"
                  step="1"
                  outlined
                  dense
                  bg-color="white"
                  label="Litros Autorizados a Dispersar (Lts) *"
                  placeholder="Ej. 40"
                  :hint="`Solicitados: ${service.lts_solicitados ?? 0} Lts`"
                  :rules="[
                    (val) =>
                      !autorizacionForm.autorizado ||
                      (val !== null &&
                        val !== '' &&
                        Number.isInteger(Number(val)) &&
                        Number(val) >= 1) ||
                      'Ingrese los litros autorizados (mínimo 1 Lto)',
                  ]"
                  lazy-rules
                >
                  <template v-slot:prepend>
                    <q-icon name="local_gas_station" color="positive" />
                  </template>
                  <template v-slot:append>
                    <span class="text-caption text-weight-bold text-grey-7"
                      >Lts</span
                    >
                  </template>
                </q-input>
              </div>

              <!-- TextInput para notas o comentario -->
              <div
                class="col-12"
                :class="
                  onlyGasolina && autorizacionForm.autorizado
                    ? 'col-md-5'
                    : 'col-md-7'
                "
              >
                <q-input
                  v-model="autorizacionForm.comentarios"
                  type="textarea"
                  rows="2"
                  autogrow
                  outlined
                  dense
                  bg-color="white"
                  :label="
                    autorizacionForm.autorizado
                      ? 'Notas o comentarios (Opcional)'
                      : 'Notas o comentarios del motivo *'
                  "
                  :placeholder="
                    autorizacionForm.autorizado
                      ? 'Observaciones o notas opcionales...'
                      : 'Indique obligatoriamente el motivo por el cual no se autoriza la orden...'
                  "
                  :rules="[
                    (val) =>
                      autorizacionForm.autorizado ||
                      (val && String(val).trim().length > 0) ||
                      'El comentario es obligatorio cuando no se autoriza la orden',
                  ]"
                  lazy-rules
                >
                  <template v-slot:prepend>
                    <q-icon
                      name="comment"
                      :color="
                        autorizacionForm.autorizado ? 'primary' : 'negative'
                      "
                    />
                  </template>
                </q-input>
              </div>

              <!-- Banner informativo de selección para autorización -->
              <div
                v-if="autorizacionForm.autorizado && !onlyGasolina"
                class="col-12"
              >
                <q-banner
                  rounded
                  dense
                  :class="
                    selectedQuotesList.length > 0
                      ? 'bg-green-1 text-green-10 border-positive'
                      : 'bg-orange-1 text-orange-10 border-orange'
                  "
                  class="q-pa-sm"
                >
                  <template v-slot:avatar>
                    <q-icon
                      :name="
                        selectedQuotesList.length > 0
                          ? 'check_circle'
                          : 'warning'
                      "
                      :color="
                        selectedQuotesList.length > 0 ? 'positive' : 'warning'
                      "
                      size="20px"
                    />
                  </template>
                  <div class="row items-center justify-between">
                    <div>
                      <strong
                        >{{ selectedQuotesList.length }} de
                        {{ conceptosAgrupados.length }} conceptos
                        seleccionados</strong
                      >
                      para autorizar.
                      <span
                        v-if="selectedQuotesList.length === 0"
                        class="text-weight-bold"
                      >
                        (Debes seleccionar al menos una cotización en los
                        conceptos de arriba).
                      </span>
                      <span v-else class="text-caption text-grey-8 q-ml-sm">
                        Total a autorizar:
                        <strong>{{
                          formatCurrency(selectedQuotesTotals.total)
                        }}</strong>
                        &bull; Las cotizaciones no elegidas se eliminarán.
                      </span>
                      <div
                        v-if="hasCaducadasSelected"
                        class="text-negative text-weight-bolder q-mt-xs row items-center"
                      >
                        <q-icon name="warning" size="18px" class="q-mr-xs text-negative" />
                        ADVERTENCIA: Una o más cotizaciones seleccionadas se encuentran CADUCADAS.
                      </div>
                    </div>
                  </div>
                </q-banner>
              </div>

              <!-- Botón para confirmar -->
              <div class="col-12 text-right">
                <q-btn
                  unelevated
                  :color="autorizacionForm.autorizado ? 'positive' : 'negative'"
                  :icon="
                    autorizacionForm.autorizado ? 'check_circle' : 'cancel'
                  "
                  :label="
                    autorizacionForm.autorizado
                      ? 'Confirmar Autorización'
                      : 'Confirmar Rechazo'
                  "
                  :loading="submittingAuth"
                  type="submit"
                  class="q-px-md text-weight-bold"
                />
              </div>
            </div>
          </q-form>
        </q-card-section>
      </q-card>

      <!-- Desplegable: Notificados y Visto Bueno (Enterado) (solo Gasolina) -->
      <q-card v-if="onlyGasolina" flat bordered class="bg-white q-mb-md">
        <q-expansion-item
          default-opened
          header-class="bg-grey-2 text-primary"
          expand-icon-class="text-primary"
        >
          <template v-slot:header>
            <q-item-section avatar>
              <q-avatar
                icon="notifications_active"
                color="teal"
                text-color="white"
                size="30px"
              />
            </q-item-section>
            <q-item-section>
              <div
                class="text-subtitle2 text-weight-bold text-primary flex items-center"
              >
                Notificados y Visto Bueno (Enterado)
                <q-badge color="teal" class="q-ml-sm">
                  {{ notificadosList.length }}
                </q-badge>
              </div>
            </q-item-section>
            <q-item-section side>
              <div
                v-if="notificadosList.length > 0"
                class="row items-center q-gutter-x-xs"
              >
                <q-badge
                  v-if="notificadosSummary.si > 0"
                  color="positive"
                  class="text-weight-bold"
                >
                  SÍ: {{ notificadosSummary.si }}
                </q-badge>
                <q-badge
                  v-if="notificadosSummary.no > 0"
                  color="negative"
                  class="text-weight-bold"
                >
                  NO: {{ notificadosSummary.no }}
                </q-badge>
                <q-badge
                  v-if="notificadosSummary.pendiente > 0"
                  color="amber-9"
                  text-color="white"
                  class="text-weight-bold"
                >
                  Pendiente: {{ notificadosSummary.pendiente }}
                </q-badge>
              </div>
            </q-item-section>
          </template>

          <q-separator />

          <div
            v-if="notificadosList.length === 0"
            class="q-pa-md text-center text-grey-6"
          >
            <q-icon name="notifications_off" size="28px" class="q-mb-xs" />
            <div class="text-caption">
              No hay notificados registrados en esta solicitud.
            </div>
          </div>

          <q-markup-table v-else flat dense separator="horizontal">
            <thead>
              <tr class="bg-grey-1 text-grey-8">
                <th class="text-left" style="width: 240px">Notificado</th>
                <th class="text-left" style="width: 240px">
                  Sucursal / Depto a Cargo
                </th>
                <th class="text-left" style="width: 165px">Visto Bueno (Vo.Bo.)</th>
                <th class="text-left">Comentarios</th>
                <th class="text-left" style="width: 165px">Fecha Enterado</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="not in notificadosList"
                :key="not.id || not.notificado_id"
              >
                <td>
                  <div class="text-weight-medium text-dark flex items-center">
                    <q-icon
                      name="person"
                      size="16px"
                      color="teal"
                      class="q-mr-xs"
                    />
                    <span>
                      {{
                        not.notificado?.nombreCompleto ||
                        `Empleado #${not.notificado_id}`
                      }}
                    </span>
                  </div>
                  <div
                    v-if="not.notificado?.correo_institucional"
                    class="text-caption text-grey-6 q-ml-md"
                  >
                    {{ not.notificado.correo_institucional }}
                  </div>
                </td>
                <td style="white-space: normal">
                  <div
                    v-if="Array.isArray(not.a_cargo) && not.a_cargo.length > 0"
                    class="row q-gutter-xs"
                  >
                    <q-badge
                      v-for="(itemCargo, idx) in not.a_cargo"
                      :key="idx"
                      :color="
                        itemCargo.tipo === 'sucursal'
                          ? 'indigo-1'
                          : 'blue-grey-1'
                      "
                      :text-color="
                        itemCargo.tipo === 'sucursal'
                          ? 'indigo-10'
                          : 'blue-grey-10'
                      "
                      class="text-weight-medium q-px-xs"
                    >
                      <q-icon
                        :name="
                          itemCargo.tipo === 'sucursal'
                            ? 'store'
                            : 'apartment'
                        "
                        size="12px"
                        class="q-mr-xs"
                      />
                      {{ itemCargo.label }}
                    </q-badge>
                  </div>
                  <span v-else class="text-caption text-grey-5">
                    Notificado adicional
                  </span>
                </td>
                <td>
                  <q-badge
                    v-if="not.vobo === true"
                    color="positive"
                    class="q-px-sm q-py-xs text-weight-bold"
                  >
                    <q-icon name="check_circle" size="13px" class="q-mr-xs" />
                    Vo.Bo. (SÍ)
                  </q-badge>
                  <q-badge
                    v-else-if="not.vobo === false"
                    color="negative"
                    class="q-px-sm q-py-xs text-weight-bold"
                  >
                    <q-icon name="cancel" size="13px" class="q-mr-xs" />
                    No de acuerdo (NO)
                  </q-badge>
                  <q-badge
                    v-else
                    color="amber-9"
                    text-color="white"
                    class="q-px-sm q-py-xs text-weight-bold"
                  >
                    <q-icon name="schedule" size="13px" class="q-mr-xs" />
                    Pendiente
                  </q-badge>
                </td>
                <td style="white-space: normal">
                  <span v-if="not.comentarios" class="text-caption text-grey-9">
                    {{ not.comentarios }}
                  </span>
                  <span v-else class="text-caption text-grey-5">-</span>
                </td>
                <td class="text-caption font-mono">
                  <template
                    v-if="not.vobo !== null && not.vobo !== undefined && not.updated_at"
                  >
                    <q-icon
                      name="schedule"
                      size="14px"
                      class="q-mr-xs text-grey-7"
                    />
                    {{ formatFechaHora(not.updated_at) }}
                  </template>
                  <span v-else class="text-grey-5">-</span>
                </td>
              </tr>
            </tbody>
          </q-markup-table>
        </q-expansion-item>
      </q-card>

      <!-- Desplegable: Modificaciones Procesadas (Autorizadas / Rechazadas) (solo Gasolina) -->
      <q-card
        v-if="onlyGasolina && modificacionesProcesadas.length > 0"
        flat
        bordered
        class="bg-white q-mb-md"
      >
        <q-expansion-item
          default-opened
          header-class="bg-grey-2 text-primary"
          expand-icon-class="text-primary"
        >
          <template v-slot:header>
            <q-item-section avatar>
              <q-avatar
                icon="published_with_changes"
                color="indigo"
                text-color="white"
                size="30px"
              />
            </q-item-section>
            <q-item-section>
              <div
                class="text-subtitle2 text-weight-bold text-primary flex items-center"
              >
                Historial de Modificaciones (Ruta / Usuario Final)
                <q-badge color="indigo" class="q-ml-sm">
                  {{ modificacionesProcesadas.length }}
                </q-badge>
              </div>
            </q-item-section>
            <q-item-section side>
              <div class="row items-center q-gutter-x-xs">
                <q-badge
                  v-if="modificacionesSummary.autorizada > 0"
                  color="positive"
                  class="text-weight-bold"
                >
                  Autorizadas: {{ modificacionesSummary.autorizada }}
                </q-badge>
                <q-badge
                  v-if="modificacionesSummary.rechazada > 0"
                  color="negative"
                  class="text-weight-bold"
                >
                  Rechazadas: {{ modificacionesSummary.rechazada }}
                </q-badge>
              </div>
            </q-item-section>
          </template>

          <q-separator />

          <q-markup-table flat dense separator="horizontal">
            <thead>
              <tr class="bg-grey-1 text-grey-8">
                <th class="text-left" style="width: 170px">Fecha / Solicitó</th>
                <th class="text-left" style="width: 120px">Campo</th>
                <th class="text-left">Valor Anterior → Valor Nuevo</th>
                <th class="text-left" style="width: 230px">Comentarios</th>
                <th class="text-left" style="width: 185px">Estatus</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="mod in modificacionesProcesadas" :key="mod.id">
                <td class="text-caption" style="white-space: normal">
                  <div class="font-mono text-grey-8">
                    {{ formatFechaHora(mod.created_at) }}
                  </div>
                  <div class="text-weight-medium text-dark">
                    {{
                      mod.solicitante?.nombreCompleto ||
                      `Empleado #${mod.solicitado_por}`
                    }}
                  </div>
                </td>
                <td>
                  <q-badge
                    :color="mod.campo === 'recorrido_url' ? 'primary' : 'indigo'"
                    class="q-px-sm text-weight-bold"
                  >
                    <q-icon
                      :name="mod.campo === 'recorrido_url' ? 'route' : 'person'"
                      size="12px"
                      class="q-mr-xs"
                    />
                    {{ mod.campo === "recorrido_url" ? "Ruta" : "Usuario Final" }}
                  </q-badge>
                </td>
                <td style="white-space: normal">
                  <div class="column q-gutter-y-xs text-caption">
                    <div>
                      <span class="text-grey-7">Anterior: </span>
                      <template v-if="mod.campo === 'recorrido_url'">
                        <a
                          v-if="mod.valor_antiguo"
                          :href="mod.valor_antiguo"
                          target="_blank"
                          class="text-grey-8"
                        >
                          Ver ruta anterior
                        </a>
                        <span v-else class="text-grey-5">Sin ruta</span>
                      </template>
                      <span v-else class="text-grey-8">
                        {{ mod.valor_antiguo_label || "Sin asignar" }}
                      </span>
                    </div>
                    <div>
                      <span class="text-grey-7">Nuevo: </span>
                      <template v-if="mod.campo === 'recorrido_url'">
                        <a
                          v-if="mod.valor_nuevo"
                          :href="mod.valor_nuevo"
                          target="_blank"
                          class="text-primary text-weight-bold"
                        >
                          Ver ruta nueva
                        </a>
                        <span v-else class="text-grey-5">-</span>
                      </template>
                      <strong v-else class="text-indigo-10">
                        {{ mod.valor_nuevo_label || mod.valor_nuevo }}
                      </strong>
                    </div>
                  </div>
                </td>
                <td class="text-caption" style="white-space: normal">
                  <div v-if="mod.comentarios" class="text-grey-9">
                    <span class="text-grey-7">Motivo: </span>
                    {{ mod.comentarios }}
                  </div>
                  <div
                    v-if="mod.comentarios_autorizacion"
                    class="q-mt-xs"
                    :class="
                      mod.autorizado === false
                        ? 'text-negative'
                        : 'text-positive'
                    "
                  >
                    <span class="text-weight-bold">Respuesta: </span>
                    {{ mod.comentarios_autorizacion }}
                  </div>
                  <span
                    v-if="!mod.comentarios && !mod.comentarios_autorizacion"
                    class="text-grey-5"
                  >
                    -
                  </span>
                </td>
                <td style="white-space: normal">
                  <div>
                    <q-badge
                      v-if="mod.autorizado === true"
                      color="positive"
                      class="q-px-sm q-py-xs text-weight-bold"
                    >
                      <q-icon name="check_circle" size="12px" class="q-mr-xs" />
                      Autorizada
                    </q-badge>
                    <q-badge
                      v-else
                      color="negative"
                      class="q-px-sm q-py-xs text-weight-bold"
                    >
                      <q-icon name="cancel" size="12px" class="q-mr-xs" />
                      Rechazada
                    </q-badge>
                  </div>
                  <div class="text-caption text-grey-7 q-mt-xs">
                    <div v-if="mod.autorizador?.nombreCompleto">
                      {{ mod.autorizador.nombreCompleto }}
                    </div>
                    <div v-if="mod.fecha_autorizado" class="font-mono">
                      {{ formatFechaHora(mod.fecha_autorizado) }}
                    </div>
                  </div>
                </td>
              </tr>
            </tbody>
          </q-markup-table>
        </q-expansion-item>
      </q-card>

      <!-- Desplegable: Historial de Servicios de la Unidad (Dashboard) -->
      <q-card flat bordered class="bg-white q-mb-md">
        <q-expansion-item
          v-model="historyExpanded"
          header-class="bg-grey-2 text-primary"
          expand-icon-class="text-primary"
        >
          <template v-slot:header>
            <q-item-section avatar>
              <q-avatar
                :icon="onlyGasolina ? 'local_gas_station' : 'analytics'"
                :color="onlyGasolina ? 'amber-9' : 'indigo-8'"
                text-color="white"
                size="30px"
              />
            </q-item-section>
            <q-item-section>
              <div
                class="text-subtitle2 text-weight-bold text-primary flex items-center"
              >
                {{
                  onlyGasolina
                    ? "Historial de Cargas de Gasolina de la Unidad (Dashboard)"
                    : "Historial de Servicios de la Unidad (Dashboard)"
                }}
                <q-badge
                  v-if="hasLoadedHistory || dashboardOrdersCount > 0"
                  :color="onlyGasolina ? 'amber-9' : 'indigo-8'"
                  class="q-ml-sm"
                >
                  {{ dashboardOrdersCount }}
                  órdenes registradas
                </q-badge>
                <q-badge
                  v-else
                  outline
                  :color="onlyGasolina ? 'amber-9' : 'indigo-8'"
                  class="q-ml-sm"
                >
                  Clic para cargar
                </q-badge>
              </div>
            </q-item-section>
            <q-item-section side>
              <div class="text-caption text-grey-8">
                Unidad:
                <strong class="text-primary">{{
                  service?.vehicle?.placas || "S/P"
                }}</strong>
              </div>
            </q-item-section>
          </template>

          <q-separator />

          <vehicle-services-dashboard
            v-if="historyExpanded"
            :vehicle="vehicleHistory || service?.vehicle"
            :loading="loadingHistory"
            :only-gasolina="onlyGasolina"
            embedded
          />
        </q-expansion-item>
      </q-card>

      <!-- Desplegable: Bitácora de Acciones y Movimientos -->
      <q-card flat bordered class="bg-white q-mb-md">
        <q-expansion-item
          :default-opened="!onlyGasolina"
          header-class="bg-grey-2 text-primary"
          expand-icon-class="text-primary"
        >
          <template v-slot:header>
            <q-item-section avatar>
              <q-avatar
                icon="history"
                color="blue-8"
                text-color="white"
                size="30px"
              />
            </q-item-section>
            <q-item-section>
              <div
                class="text-subtitle2 text-weight-bold text-primary flex items-center"
              >
                Bitácora de Movimientos
                <q-badge color="blue-8" class="q-ml-sm">
                  {{ bitacoraList.length }}
                </q-badge>
              </div>
            </q-item-section>
            <q-item-section side>
              <div
                v-if="bitacoraList.length > 0"
                class="text-caption text-grey-7"
              >
                Último:
                <span class="text-weight-bold">{{
                  bitacoraList[0]?.estatus?.nombre || "Registrado"
                }}</span>
              </div>
            </q-item-section>
          </template>

          <q-separator />

          <div
            v-if="bitacoraList.length === 0"
            class="q-pa-md text-center text-grey-6"
          >
            <q-icon name="history_toggle_off" size="28px" class="q-mb-xs" />
            <div class="text-caption">
              No hay registros en la bitácora de esta orden.
            </div>
          </div>

          <q-markup-table v-else flat dense separator="horizontal">
            <thead>
              <tr class="bg-grey-1 text-grey-8">
                <th class="text-left" style="width: 175px">Fecha y Hora</th>
                <th class="text-left" style="width: 140px">Estatus</th>
                <th class="text-left" style="width: 250px">
                  Usuario / Empleado
                </th>
                <th class="text-left">Comentarios</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in bitacoraList" :key="item.id">
                <td class="text-caption font-mono">
                  <q-icon
                    name="schedule"
                    size="14px"
                    class="q-mr-xs text-grey-7"
                  />
                  {{ formatFechaHora(item.created_at) }}
                </td>
                <td>
                  <q-badge
                    :style="
                      item.estatus?.color
                        ? { backgroundColor: item.estatus.color }
                        : null
                    "
                    :color="!item.estatus?.color ? 'primary' : null"
                    class="q-px-sm"
                  >
                    {{ item.estatus?.nombre || "Sin estatus" }}
                  </q-badge>
                </td>
                <td>
                  <div class="text-weight-medium text-dark flex items-center">
                    <q-icon
                      :name="item.user?.empleado ? 'badge' : 'person'"
                      size="16px"
                      class="q-mr-xs text-grey-7"
                    />
                    <span>{{ getUsuarioNombre(item) }}</span>
                  </div>
                  <div
                    v-if="item.user?.empleado && item.user?.name"
                    class="text-caption text-grey-6 q-ml-md"
                  >
                    Usuario: {{ item.user.name }}
                  </div>
                </td>
                <td style="white-space: normal">
                  {{ item.comentarios || "-" }}
                </td>
              </tr>
            </tbody>
          </q-markup-table>
        </q-expansion-item>
      </q-card>
    </q-card-section>
  </q-card>

  <!-- Modal de Decisión / Resumen para Autorización -->
  <q-dialog v-model="confirmAuthModal" persistent>
    <q-card style="width: 900px; max-width: 95vw">
      <q-card-section class="bg-primary text-white row items-center q-py-sm">
        <q-avatar
          icon="verified"
          color="white"
          text-color="primary"
          size="32px"
        />
        <div class="text-subtitle1 text-weight-bold q-ml-sm">
          Confirmar Autorización de Orden de Compra
        </div>
        <q-space />
        <q-btn
          icon="close"
          flat
          round
          dense
          v-close-popup
          :disable="submittingAuth"
        />
      </q-card-section>

      <q-card-section class="q-pa-md">
        <div class="text-h6 text-grey-9 text-weight-bold q-mb-xs">
          ¿Estás seguro de autorizar los siguientes conceptos?
        </div>
        <div class="text-caption text-grey-7 q-mb-md">
          Se autorizará la orden de compra con las cotizaciones seleccionadas a
          continuación:
        </div>

        <!-- Resumen de Órdenes a Generar por Proveedor -->
        <div class="q-mb-md">
          <!-- Alerta de Cotizaciones Caducadas Seleccionadas -->
          <q-banner
            v-if="hasCaducadasSelected"
            rounded
            class="bg-red-1 text-negative border-negative q-mb-sm q-pa-sm"
          >
            <template v-slot:avatar>
              <q-icon name="warning" color="negative" size="26px" />
            </template>
            <div class="text-subtitle2 text-weight-bolder">
              ¡Atención! Has seleccionado cotizaciones CADUCADAS
            </div>
            <div class="text-caption">
              Una o más cotizaciones elegidas tienen la fecha de vigencia vencida. Verifique condiciones y precios con el proveedor antes de continuar.
            </div>
          </q-banner>

          <!-- Caso 1: Todos del mismo proveedor -->
          <div
            v-if="proveedoresSeleccionados.length === 1"
            class="q-pa-sm rounded-borders bg-blue-1 text-blue-10 border-blue row items-center justify-between"
          >
            <div class="row items-center q-gutter-x-sm">
              <q-icon name="receipt_long" size="24px" color="primary" />
              <div>
                <div class="text-subtitle2 text-weight-bold">
                  Se generará 1 Orden de Compra
                </div>
                <div class="text-caption text-blue-9">
                  Todos los conceptos pertenecen al mismo proveedor:
                  <strong>{{ proveedoresSeleccionados[0].nombre }}</strong
                  >.
                </div>
              </div>
            </div>
            <q-badge
              color="primary"
              class="text-subtitle2 text-weight-bolder q-px-sm"
            >
              {{ formatCurrency(proveedoresSeleccionados[0].total) }}
            </q-badge>
          </div>

          <!-- Caso 2: Múltiples proveedores -->
          <div
            v-else-if="proveedoresSeleccionados.length > 1"
            class="q-pa-sm rounded-borders bg-indigo-1 text-indigo-10 border-indigo"
          >
            <div class="row items-center q-gutter-x-sm q-mb-xs">
              <q-icon name="alt_route" size="24px" color="indigo-8" />
              <div>
                <div class="text-subtitle2 text-weight-bold">
                  Se generarán {{ proveedoresSeleccionados.length }} Órdenes de
                  Compra independientes
                </div>
                <div class="text-caption text-grey-8">
                  Al haber diferentes proveedores, se creará una orden de compra
                  para cada uno. Todas compartirán el
                  <strong>mismo folio de Autorización de Compras</strong>:
                </div>
              </div>
            </div>
            <div class="row q-col-gutter-xs q-mt-xs">
              <div
                v-for="(provGroup, pIdx) in proveedoresSeleccionados"
                :key="provGroup.id"
                class="col-12 col-sm-6"
              >
                <div
                  class="q-pa-xs q-px-sm rounded-borders bg-white border-grey row items-center justify-between"
                >
                  <div
                    class="row items-center q-gutter-x-xs ellipsis"
                    style="max-width: 70%"
                  >
                    <q-badge color="indigo-8" outline class="text-weight-bold">
                      OC #{{ pIdx + 1 }}
                    </q-badge>
                    <span class="text-weight-bold ellipsis text-caption">{{
                      provGroup.nombre
                    }}</span>
                    <span class="text-caption text-grey-7"
                      >({{ provGroup.conceptosCount }} concepto{{
                        provGroup.conceptosCount > 1 ? "s" : ""
                      }})</span
                    >
                  </div>
                  <div
                    class="text-caption text-weight-bolder text-positive font-mono"
                  >
                    {{ formatCurrency(provGroup.total) }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Tabla resumen de cotizaciones seleccionadas -->
        <q-markup-table
          flat
          bordered
          dense
          separator="horizontal"
          class="q-mb-md"
        >
          <thead>
            <tr class="bg-blue-grey-1 text-grey-8 text-caption">
              <th class="text-left" style="width: 220px">Concepto</th>
              <th class="text-center" style="width: 120px">Cotización</th>
              <th class="text-left">Proveedor / Taller</th>
              <th class="text-center" style="width: 120px">Válido hasta</th>
              <th class="text-center">Cant.</th>
              <th class="text-right">P. Unitario</th>
              <th class="text-right">Subtotal</th>
              <th class="text-right">IVA</th>
              <th class="text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(item, idx) in selectedQuotesList" :key="idx">
              <td class="text-left">
                <div class="text-weight-bold text-primary">
                  {{ item.concepto.servicio?.nombre || "Servicio" }}
                </div>
                <div class="text-caption text-grey-7">
                  {{ item.concepto.descripcion || "Sin descripción" }}
                  <span
                    v-if="
                      item.concepto.llanta_anchura ||
                      item.concepto.llanta_altura ||
                      item.concepto.llanta_rin
                    "
                  >
                    ({{ item.concepto.llanta_anchura || "-" }}/{{
                      item.concepto.llanta_altura || "-"
                    }}
                    R{{ item.concepto.llanta_rin || "-" }})
                  </span>
                </div>
              </td>
              <td class="text-center">
                <q-badge
                  color="teal-8"
                  outline
                  class="text-weight-bold q-px-xs"
                >
                  Cotización #{{ item.cotizacionIndex }}
                </q-badge>
              </td>
              <td class="text-left text-weight-medium">
                <div class="row items-center q-gutter-x-xs">
                  <q-icon name="storefront" color="primary" size="14px" />
                  <span>{{ item.cotizacion.proveedor?.nombre || "-" }}</span>
                </div>
                <div
                  v-if="
                    item.cotizacion.forma_pago ||
                    item.cotizacion.formaPago ||
                    item.cotizacion.metodo_pago ||
                    item.cotizacion.metodoPago ||
                    item.cotizacion.uso_cfdi ||
                    item.cotizacion.usoCfdi
                  "
                  class="row items-center q-gutter-x-xs q-mt-xs wrap"
                >
                  <q-badge
                    v-if="
                      item.cotizacion.formaPago || item.cotizacion.forma_pago
                    "
                    color="blue-grey-1"
                    text-color="blue-grey-9"
                    class="text-caption text-weight-normal border-grey"
                  >
                    <q-icon name="payments" size="11px" class="q-mr-xs" />
                    {{
                      (item.cotizacion.formaPago || item.cotizacion.forma_pago)
                        .clave
                    }}
                    -
                    {{
                      (item.cotizacion.formaPago || item.cotizacion.forma_pago)
                        .nombre
                    }}
                  </q-badge>
                  <q-badge
                    v-if="
                      item.cotizacion.metodoPago || item.cotizacion.metodo_pago
                    "
                    color="blue-grey-1"
                    text-color="blue-grey-9"
                    class="text-caption text-weight-normal border-grey"
                  >
                    <q-icon name="credit_card" size="11px" class="q-mr-xs" />
                    {{
                      (
                        item.cotizacion.metodoPago ||
                        item.cotizacion.metodo_pago
                      ).clave
                    }}
                  </q-badge>
                  <q-badge
                    v-if="item.cotizacion.usoCfdi || item.cotizacion.uso_cfdi"
                    color="blue-grey-1"
                    text-color="blue-grey-9"
                    class="text-caption text-weight-normal border-grey"
                  >
                    <q-icon name="receipt_long" size="11px" class="q-mr-xs" />
                    {{
                      (item.cotizacion.usoCfdi || item.cotizacion.uso_cfdi)
                        .clave
                    }}
                  </q-badge>
                </div>
              </td>
              <td class="text-center">
                <template v-if="item.cotizacion.valido_hasta">
                  <template v-if="isCotizacionVigente(item.cotizacion.valido_hasta)">
                    <q-badge
                      color="teal-8"
                      outline
                      class="text-weight-bold q-px-xs"
                    >
                      <q-icon
                        name="event_available"
                        size="12px"
                        class="q-mr-xs"
                      />
                      {{ formatFecha(item.cotizacion.valido_hasta) }}
                    </q-badge>
                  </template>
                  <template v-else>
                    <q-badge
                      color="negative"
                      text-color="white"
                      class="text-weight-bolder q-px-sm q-py-xs shadow-1"
                    >
                      <q-icon name="warning" size="12px" class="q-mr-xs" />
                      CADUCADA
                    </q-badge>
                    <div
                      class="text-caption text-negative text-weight-bold q-mt-xs font-mono"
                      style="font-size: 10.5px"
                    >
                      Venció: {{ formatFecha(item.cotizacion.valido_hasta) }}
                    </div>
                  </template>
                </template>
                <span v-else class="text-caption text-grey-5">-</span>
              </td>
              <td class="text-center font-mono">
                {{ item.cotizacion.cantidad || 1 }}
              </td>
              <td class="text-right font-mono">
                {{
                  item.cotizacion.precio_unitario
                    ? formatCurrency(item.cotizacion.precio_unitario)
                    : "-"
                }}
              </td>
              <td class="text-right font-mono">
                {{ formatCurrency(item.cotizacion.subtotal) }}
              </td>
              <td class="text-right font-mono">
                {{ formatCurrency(item.cotizacion.iva) }}
              </td>
              <td class="text-right font-mono text-weight-bold text-positive">
                {{ formatCurrency(item.cotizacion.total) }}
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr class="bg-grey-2 text-weight-bolder">
              <td colspan="6" class="text-right text-subtitle2">
                Total Autorizado:
              </td>
              <td class="text-right font-mono">
                {{ formatCurrency(selectedQuotesTotals.subtotal) }}
              </td>
              <td class="text-right font-mono">
                {{ formatCurrency(selectedQuotesTotals.iva) }}
              </td>
              <td class="text-right font-mono text-positive text-subtitle1">
                {{ formatCurrency(selectedQuotesTotals.total) }}
              </td>
            </tr>
          </tfoot>
        </q-markup-table>

        <!-- Banner de advertencia sobre eliminación permanente de S3 y BD -->
        <q-banner rounded class="bg-amber-1 text-amber-10 border-amber q-pa-sm">
          <template v-slot:avatar>
            <q-icon name="warning" color="amber-9" size="24px" />
          </template>
          <div class="text-weight-bold">
            Aviso importante sobre el almacenamiento:
          </div>
          <div class="text-caption">
            Al confirmar la autorización, todas las cotizaciones
            <strong>no seleccionadas</strong> se eliminarán permanentemente
            junto con sus archivos de cotización PDF. Esta acción no se puede
            revertir.
          </div>
        </q-banner>
      </q-card-section>

      <q-separator />

      <q-card-actions align="right" class="q-pa-md bg-grey-1">
        <q-btn
          flat
          label="Cancelar"
          color="grey-8"
          v-close-popup
          :disable="submittingAuth"
        />
        <q-btn
          unelevated
          label="Sí, Autorizar Orden"
          color="positive"
          icon="check_circle"
          :loading="submittingAuth"
          @click="executeAuthorization"
          class="q-px-md text-weight-bold"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- Modal: Ver Foto del Kilometraje Real en Grande -->
  <q-dialog v-model="showFotoKmModal">
    <q-card style="width: 780px; max-width: 96vw">
      <q-card-section
        class="row items-center justify-between text-white q-py-sm"
        :class="evidenciaPreviewMode === 'ticket' ? 'bg-teal' : 'bg-primary'"
      >
        <div class="row items-center q-gutter-x-sm">
          <q-icon
            :name="
              evidenciaPreviewMode === 'ticket'
                ? 'receipt_long'
                : 'photo_camera'
            "
            size="22px"
          />
          <div>
            <div class="text-subtitle1 text-weight-bold">
              {{
                evidenciaPreviewMode === "ticket"
                  ? "Evidencia de Ticket"
                  : "Evidencia de Kilometraje"
              }}
              - Solicitud #{{ service?.id }} ({{
                service?.vehicle?.placas || "S/P"
              }})
            </div>
            <div class="text-caption text-blue-1">
              {{
                evidenciaPreviewMode === "ticket"
                  ? "Ticket de carga de combustible"
                  : "Verifica que el odómetro coincida con el kilometraje capturado"
              }}
            </div>
          </div>
        </div>
        <q-btn icon="close" flat round dense v-close-popup />
      </q-card-section>

      <q-card-section
        v-if="evidenciaPreviewMode !== 'ticket'"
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
          {{ service?.km_evento ? formatKm(service.km_evento) : "No reg." }}
        </q-badge>
      </q-card-section>

      <q-separator />

      <q-card-section class="q-pa-sm bg-grey-10 flex flex-center">
        <iframe
          v-if="currentEvidenciaUrl && isPdfSource(currentEvidenciaUrl)"
          :src="currentEvidenciaUrl"
          title="Evidencia PDF"
          style="width: 100%; height: 72vh; border: 0; background: #fff"
        />
        <img
          v-else-if="currentEvidenciaUrl"
          :src="currentEvidenciaUrl"
          alt="Evidencia"
          style="max-width: 100%; max-height: 72vh; object-fit: contain"
        />
      </q-card-section>

      <q-card-actions align="between" class="bg-grey-2 q-px-md">
        <q-btn
          v-if="currentEvidenciaUrl"
          flat
          dense
          no-caps
          color="primary"
          icon="open_in_new"
          :label="
            isPdfSource(currentEvidenciaUrl)
              ? 'Abrir PDF en pestaña nueva'
              : 'Abrir imagen en pestaña nueva'
          "
          type="a"
          :href="currentEvidenciaUrl"
          target="_blank"
        />
        <q-btn flat label="Cerrar" color="grey-8" v-close-popup />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- Modal: Autorizar / Rechazar Modificación de Solicitud -->
  <q-dialog v-model="showAuthModModal" persistent>
    <q-card style="width: 520px; max-width: 95vw">
      <q-card-section
        class="row items-center text-white q-py-sm"
        :class="authModForm.autorizado ? 'bg-positive' : 'bg-negative'"
      >
        <q-avatar
          :icon="authModForm.autorizado ? 'check_circle' : 'cancel'"
          color="white"
          :text-color="authModForm.autorizado ? 'positive' : 'negative'"
          size="32px"
        />
        <div class="q-ml-sm">
          <div class="text-subtitle1 text-weight-bold">
            {{
              authModForm.autorizado
                ? "Autorizar Modificación"
                : "Rechazar Modificación"
            }}
          </div>
          <div class="text-caption" style="opacity: 0.9">
            Campo:
            {{
              selectedModificacion?.campo === "recorrido_url"
                ? "Ruta (Google Maps)"
                : "Usuario Final"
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
          :disable="savingAuthMod"
        />
      </q-card-section>

      <q-form ref="authModFormRef" @submit.prevent="submitAuthModificacion">
        <q-card-section class="q-gutter-y-sm">
          <div class="bg-grey-1 q-pa-sm rounded-borders text-caption" style="border: 1px solid #e0e0e0">
            <div>
              <span class="text-grey-7">Anterior: </span>
              <strong>{{ selectedModificacion?.valor_antiguo_label || "Sin valor" }}</strong>
            </div>
            <div class="q-mt-xs">
              <span class="text-grey-7">Nuevo: </span>
              <strong class="text-indigo-10">
                {{
                  selectedModificacion?.valor_nuevo_label ||
                  selectedModificacion?.valor_nuevo
                }}
              </strong>
            </div>
            <div v-if="selectedModificacion?.comentarios" class="q-mt-xs text-grey-8">
              <span class="text-grey-7">Motivo solicitante: </span>
              {{ selectedModificacion.comentarios }}
            </div>
          </div>

          <q-checkbox
            v-if="pendingSameGroupCount > 1"
            v-model="authModForm.aplicar_grupo"
            dense
            :label="`Aplicar esta misma decisión a los ${pendingSameGroupCount} cambios enviados en el mismo grupo`"
          />

          <q-input
            v-model="authModForm.comentarios_autorizacion"
            type="textarea"
            outlined
            dense
            autogrow
            :rows="3"
            :label="
              authModForm.autorizado
                ? 'Comentarios de autorización (opcional)'
                : 'Motivo del rechazo (obligatorio) *'
            "
            :rules="[
              (val) =>
                authModForm.autorizado ||
                (Boolean(val) && String(val).trim().length > 0) ||
                'Debe indicar el motivo cuando rechaza una modificación.',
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
            :disable="savingAuthMod"
          />
          <q-btn
            type="submit"
            unelevated
            :color="authModForm.autorizado ? 'positive' : 'negative'"
            :icon="authModForm.autorizado ? 'check' : 'close'"
            :label="
              authModForm.autorizado
                ? 'Confirmar Autorización'
                : 'Confirmar Rechazo'
            "
            class="text-weight-bold q-px-md"
            :loading="savingAuthMod"
          />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref, computed, watch, defineAsyncComponent } from "vue";
import { date, useQuasar } from "quasar";
import { api } from "src/boot/axios";
import { isPdfSource } from "src/utils/imageToCompressedPdf";
import {
  sendRequest,
  dataIncomplete,
  checkPuesto,
  checkPuestoIncludes,
  checkRole,
} from "src/boot/functions";

const VehicleServicesDashboard = defineAsyncComponent(() =>
  import("src/components/Vehicle/VehicleServicesDashboard.vue")
);

const props = defineProps({
  service: {
    type: Object,
    default: () => ({}),
  },
  authEndpoint: {
    type: String,
    default: "/api/service/autorizar",
  },
  onlyGasolina: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["authorized", "reviewed", "edit", "modificacion-updated"]);

const VEHICLE_HISTORY_CACHE_TTL_MS = 2 * 60 * 1000;
const vehicleHistoryCache = new Map();

const vehicleHistory = ref(null);
const loadingHistory = ref(false);
const hasLoadedHistory = ref(false);
const historyExpanded = ref(!props.onlyGasolina);

const loadVehicleHistory = async (vehicleId, { force = false } = {}) => {
  const id = Number(vehicleId || 0);
  if (!id) {
    vehicleHistory.value = null;
    hasLoadedHistory.value = false;
    return;
  }

  const cached = vehicleHistoryCache.get(id);
  if (
    !force &&
    cached &&
    Date.now() - cached.ts < VEHICLE_HISTORY_CACHE_TTL_MS
  ) {
    vehicleHistory.value = cached.data;
    hasLoadedHistory.value = true;
    return;
  }

  loadingHistory.value = true;
  try {
    const response = await api.get(`/api/vehicle/${id}`);
    const res = response?.data?.data ?? response?.data;
    if (res) {
      vehicleHistory.value = res;
      hasLoadedHistory.value = true;
      vehicleHistoryCache.set(id, { data: res, ts: Date.now() });
    }
  } catch (e) {
    console.error("Error al cargar historial del vehículo:", e);
  } finally {
    loadingHistory.value = false;
  }
};

const isGasolinaDetalle = (det) => {
  const sName = (det.servicio?.nombre || "").toLowerCase();
  const tName = (
    det.servicio?.tipo_servicio?.nombre ||
    det.servicio?.tipoServicio?.nombre ||
    ""
  ).toLowerCase();
  const tId = Number(
    det.servicio?.tipo_servicio_id || det.servicio?.tipoServicio?.id || 0
  );
  return tName === "gasolina" || tId === 14 || sName.includes("gasolina");
};

const isGasolinaOrden = (orden) => {
  const detalles =
    orden.detalles || orden.detalles_servicio || orden.detallesServicio || [];
  return detalles.some((d) => {
    const sName = (d.servicio?.nombre || "").toLowerCase();
    const tName = (
      d.servicio?.tipo_servicio?.nombre ||
      d.servicio?.tipoServicio?.nombre ||
      ""
    ).toLowerCase();
    const tId = Number(
      d.servicio?.tipo_servicio_id || d.servicio?.tipoServicio?.id || 0
    );
    return tName === "gasolina" || tId === 14 || sName.includes("gasolina");
  });
};

const dashboardOrdersCount = computed(() => {
  if (props.onlyGasolina) {
    const rawGas =
      vehicleHistory.value?.dispersiones_gasolina ||
      vehicleHistory.value?.dispersionesGasolina ||
      props.service?.vehicle?.dispersiones_gasolina ||
      props.service?.vehicle?.dispersionesGasolina ||
      [];
    return rawGas.length;
  }

  const raw =
    vehicleHistory.value?.ordenes_servicio ||
    vehicleHistory.value?.ordenesServicio ||
    props.service?.vehicle?.ordenes_servicio ||
    props.service?.vehicle?.ordenesServicio ||
    [];
  return raw.filter((o) => !isGasolinaOrden(o)).length;
});

watch(
  [() => props.service?.vehicle_id || props.service?.vehicle?.id, historyExpanded],
  ([newId, isExpanded], [oldId]) => {
    const id = Number(newId || 0);
    if (!id) {
      vehicleHistory.value = null;
      hasLoadedHistory.value = false;
      return;
    }

    if (Number(oldId || 0) !== id) {
      const cached = vehicleHistoryCache.get(id);
      if (cached && Date.now() - cached.ts < VEHICLE_HISTORY_CACHE_TTL_MS) {
        vehicleHistory.value = cached.data;
        hasLoadedHistory.value = true;
      } else {
        vehicleHistory.value = null;
        hasLoadedHistory.value = false;
      }
    }

    if (isExpanded) {
      loadVehicleHistory(id);
    }
  },
  { immediate: true }
);

const $q = useQuasar();
const autorizarFormRef = ref(null);
const submittingAuth = ref(false);

const revisionFormRef = ref(null);
const submittingRevision = ref(false);
const revisionForm = ref({
  accion: "aprobar",
  comentarios: "",
});

const autorizacionForm = ref({
  autorizado: true,
  lts_dispersados: null,
  comentarios: "",
});

const selectedQuotes = ref({});
const confirmAuthModal = ref(false);
const showFotoKmModal = ref(false);
const evidenciaPreviewMode = ref("foto_km"); // 'foto_km' | 'ticket'

const currentEvidenciaUrl = computed(() => {
  return evidenciaPreviewMode.value === "ticket"
    ? props.service?.ticket_url || null
    : props.service?.foto_km_url || null;
});

const openEvidenciaPreview = (mode) => {
  evidenciaPreviewMode.value = mode;
  showFotoKmModal.value = true;
};

const estatusNombre = computed(() => {
  return (props.service?.estatus?.nombre || "").trim().toLowerCase();
});

const isEnRevision = computed(() => {
  return (
    estatusNombre.value === "en revisión" ||
    estatusNombre.value === "en revision" ||
    Number(props.service?.estatus_id) === 181
  );
});

const isSolicitado = computed(() => {
  return estatusNombre.value === "solicitado";
});

const isACorregir = computed(() => {
  return (
    estatusNombre.value === "a corregir" ||
    Number(props.service?.estatus_id) === 182
  );
});

const isAutorizado = computed(() => {
  return estatusNombre.value === "autorizado";
});

const isNoAutorizado = computed(() => {
  return estatusNombre.value === "no autorizado";
});

const isTotalPending = computed(() => {
  return (
    isSolicitado.value ||
    isEnRevision.value ||
    isACorregir.value ||
    isNoAutorizado.value
  );
});

const latestCorreccionComment = computed(() => {
  const bitacora = props.service?.bitacora || [];
  const entries = bitacora.filter(
    (b) =>
      (b.estatus?.nombre || "").trim().toLowerCase() === "a corregir" ||
      Number(b.estatus_id) === 182
  );
  if (entries.length > 0) {
    const sorted = [...entries].sort((a, b) => (b.id || 0) - (a.id || 0));
    return sorted[0]?.comentarios || "Sin comentarios especificados.";
  }
  return null;
});

const canReview = computed(() => {
  if (props.onlyGasolina) return false;
  const isCoordOrAdmin =
    checkPuestoIncludes("Coordinador de compras") || checkRole("Admin");
  return isCoordOrAdmin && isEnRevision.value;
});

const canAuthorizeGasolina = computed(() => {
  return (
    checkPuestoIncludes("Director administrativo") ||
    checkRole("Director administrativo") ||
    checkPuestoIncludes("Coordinador de compras") ||
    checkRole("Coordinador de compras") ||
    checkRole("Admin")
  );
});

const isCancelada = computed(() => {
  return (
    (props.service?.estatus?.nombre || "").trim().toLowerCase() === "cancelada"
  );
});

const canShowDirectorAuth = computed(() => {
  if (isCancelada.value) return false;
  if (props.onlyGasolina) {
    return canAuthorizeGasolina.value;
  }
  return checkPuestoIncludes("Director administrativo") && isSolicitado.value;
});

const printing = ref(false);

const printOrdenCompra = async () => {
  if (!isAutorizado.value || !props.service?.id) {
    $q.notify({
      type: "warning",
      message: "Solo se puede imprimir una orden de compra autorizada.",
    });
    return;
  }
  printing.value = true;
  try {
    const res = await sendRequest(
      "GET",
      null,
      `/api/service/${props.service.id}/pdf`,
      ""
    );
    if (res) {
      const base64Response = await fetch(`data:application/pdf;base64,${res}`);
      const blob = await base64Response.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank");
    }
  } catch (error) {
    $q.notify({
      type: "negative",
      message: "Error al generar el formato impreso de la orden de compra.",
    });
  } finally {
    printing.value = false;
  }
};

const canAuthorize = computed(() => {
  if (props.onlyGasolina) {
    return canAuthorizeGasolina.value && isTotalPending.value;
  }
  if (canShowDirectorAuth.value) return true;
  if (canReview.value && revisionForm.value.accion === "autorizar_final") {
    return true;
  }
  return false;
});

const isSelectingQuotes = computed(() => {
  return (
    (canShowDirectorAuth.value && autorizacionForm.value.autorizado) ||
    (canReview.value && revisionForm.value.accion === "autorizar_final")
  );
});

const selectQuoteForConcept = (conceptKey, cotId) => {
  if (selectedQuotes.value[conceptKey] === cotId) {
    selectedQuotes.value[conceptKey] = null;
  } else {
    selectedQuotes.value[conceptKey] = cotId;
  }
};

const initSelectedQuotes = () => {
  const next = { ...selectedQuotes.value };
  conceptosAgrupados.value.forEach((concepto) => {
    const currentVal = next[concepto.key];
    const quoteExists = concepto.cotizaciones?.some((q) => q.id === currentVal);
    if (!quoteExists) {
      if (concepto.cotizaciones && concepto.cotizaciones.length === 1) {
        next[concepto.key] = concepto.cotizaciones[0].id;
      } else {
        next[concepto.key] = null;
      }
    }
  });
  selectedQuotes.value = next;
};

const selectedQuotesList = computed(() => {
  const list = [];
  conceptosAgrupados.value.forEach((c, cIdx) => {
    const selId = selectedQuotes.value[c.key];
    if (selId) {
      const qIdx = c.cotizaciones.findIndex((q) => q.id === selId);
      if (qIdx !== -1) {
        list.push({
          concepto: c,
          conceptoIndex: cIdx + 1,
          cotizacion: c.cotizaciones[qIdx],
          cotizacionIndex: qIdx + 1,
        });
      }
    }
  });
  return list;
});

const hasCaducadasSelected = computed(() => {
  return selectedQuotesList.value.some(
    (item) =>
      item.cotizacion?.valido_hasta &&
      !isCotizacionVigente(item.cotizacion.valido_hasta)
  );
});

const selectedQuotesTotals = computed(() => {
  return selectedQuotesList.value.reduce(
    (acc, item) => {
      const q = item.cotizacion;
      acc.subtotal += Number(q.subtotal || 0);
      acc.iva += Number(q.iva || 0);
      acc.total += Number(q.total || 0);
      return acc;
    },
    { subtotal: 0, iva: 0, total: 0 }
  );
});

const proveedoresSeleccionados = computed(() => {
  const map = new Map();
  selectedQuotesList.value.forEach((item) => {
    const pId =
      item.cotizacion.proveedor_id ||
      item.cotizacion.proveedor?.id ||
      "sin_prov";
    const pNombre =
      item.cotizacion.proveedor?.razon_social ||
      item.cotizacion.proveedor?.nombre ||
      "Proveedor no asignado";

    if (!map.has(pId)) {
      map.set(pId, {
        id: pId,
        nombre: pNombre,
        conceptosCount: 0,
        subtotal: 0,
        iva: 0,
        total: 0,
        items: [],
      });
    }

    const group = map.get(pId);
    group.conceptosCount += 1;
    group.subtotal += Number(item.cotizacion.subtotal || 0);
    group.iva += Number(item.cotizacion.iva || 0);
    group.total += Number(item.cotizacion.total || 0);
    group.items.push(item);
  });
  return Array.from(map.values());
});

watch(
  () => props.service,
  (newSrv) => {
    if (newSrv) {
      revisionForm.value = {
        accion: "aprobar",
        comentarios: "",
      };
      if (revisionFormRef.value) {
        revisionFormRef.value.resetValidation();
      }

      const isNoAutorizado =
        (newSrv.estatus?.nombre || "").toLowerCase() === "no autorizado";
      autorizacionForm.value = {
        autorizado: !isNoAutorizado,
        lts_dispersados:
          newSrv.lts_dispersados ?? newSrv.lts_solicitados ?? null,
        comentarios: "",
      };
      if (autorizarFormRef.value) {
        autorizarFormRef.value.resetValidation();
      }
    }
  },
  { immediate: true }
);

watch(
  () => revisionForm.value.accion,
  (newAccion) => {
    if (revisionFormRef.value) {
      revisionFormRef.value.resetValidation();
    }
    if (newAccion === "autorizar_final") {
      initSelectedQuotes();
    }
  }
);

const submitRevision = async () => {
  if (!props.service?.id) return;
  if (!revisionFormRef.value) return;

  const isValid = await revisionFormRef.value.validate();
  if (!isValid) {
    dataIncomplete();
    return;
  }

  // Opción 4: Autorización final directa desde revisión
  if (revisionForm.value.accion === "autorizar_final") {
    if (selectedQuotesList.value.length === 0) {
      $q.notify({
        type: "warning",
        icon: "warning",
        message:
          "Debe seleccionar al menos una cotización en los conceptos para autorizar la orden de compra.",
        position: "top",
      });
      return;
    }

    autorizacionForm.value.autorizado = true;
    autorizacionForm.value.comentarios =
      revisionForm.value.comentarios?.trim() || "";
    confirmAuthModal.value = true;
    return;
  }

  submittingRevision.value = true;
  try {
    const payload = {
      orden_servicio_id: props.service.id,
      accion: revisionForm.value.accion,
      comentarios: revisionForm.value.comentarios?.trim() || null,
    };

    const res = await sendRequest(
      "POST",
      payload,
      "/api/service/revision",
      ""
    );

    $q.notify({
      type: "positive",
      message:
        revisionForm.value.accion === "aprobar"
          ? "Orden pre-autorizada correctamente y enviada a la Dirección Administrativa."
          : revisionForm.value.accion === "corregir"
          ? "Orden enviada a corregir al solicitante con observaciones."
          : "Orden de compra rechazada en revisión.",
    });

    emit("authorized", res || props.service);
    emit("reviewed", res || props.service);
  } finally {
    submittingRevision.value = false;
  }
};

watch(
  () => autorizacionForm.value.autorizado,
  (val) => {
    if (val && autorizarFormRef.value) {
      autorizarFormRef.value.resetValidation();
    }
  }
);

const submitAutorizacion = async () => {
  if (!props.service?.id) return;

  const isValid = await autorizarFormRef.value.validate();
  if (!isValid) {
    dataIncomplete();
    return;
  }

  // Flujo aislado para Dispersión de Gasolina
  if (props.onlyGasolina) {
    submittingAuth.value = true;
    try {
      const payload = {
        dispersion_id: props.service.id,
        autorizado: Boolean(autorizacionForm.value.autorizado),
        lts_dispersados: autorizacionForm.value.autorizado
          ? Number(autorizacionForm.value.lts_dispersados)
          : null,
        comentarios: autorizacionForm.value.comentarios?.trim() || null,
      };

      const res = await sendRequest(
        "POST",
        payload,
        props.authEndpoint || "/api/gasolina/autorizar"
      );
      emit("authorized", res || props.service);
    } finally {
      submittingAuth.value = false;
    }
    return;
  }

  // Rechazo de orden
  if (!autorizacionForm.value.autorizado) {
    submittingAuth.value = true;
    try {
      const payload = {
        orden_servicio_id: props.service.id,
        autorizado: false,
        comentarios: autorizacionForm.value.comentarios?.trim() || null,
      };

      const res = await sendRequest(
        "POST",
        payload,
        props.authEndpoint || "/api/service/autorizar"
      );
      emit("authorized", res || props.service);
    } finally {
      submittingAuth.value = false;
    }
    return;
  }

  // Autorización de compra: validar que haya al menos una cotización seleccionada
  if (selectedQuotesList.value.length === 0) {
    $q.notify({
      type: "warning",
      icon: "warning",
      message:
        "Debe seleccionar al menos una cotización en los conceptos para autorizar la orden de compra.",
      position: "top",
    });
    return;
  }

  confirmAuthModal.value = true;
};

const executeAuthorization = async () => {
  if (!props.service?.id) return;

  const selectedIds = selectedQuotesList.value.map(
    (item) => item.cotizacion.id
  );

  submittingAuth.value = true;
  try {
    const payload = {
      orden_servicio_id: props.service.id,
      autorizado: true,
      comentarios: autorizacionForm.value.comentarios?.trim() || null,
      detalles_ids: selectedIds,
    };

    const res = await sendRequest(
      "POST",
      payload,
      props.authEndpoint || "/api/service/autorizar"
    );
    confirmAuthModal.value = false;
    emit("authorized", res || props.service);
    emit("reviewed", res || props.service);
  } finally {
    submittingAuth.value = false;
  }
};

const detallesList = computed(() => {
  return (
    props.service?.detalles ||
    props.service?.detalles_servicio ||
    props.service?.detallesServicio ||
    []
  );
});

const conceptosAgrupados = computed(() => {
  const map = new Map();
  detallesList.value.forEach((d) => {
    const srvId = d.servicio_id || d.servicio?.id || "sin_id";
    const desc = (d.descripcion || "").trim();
    const anchura = d.llanta_anchura ?? "";
    const altura = d.llanta_altura ?? "";
    const rin = d.llanta_rin ?? "";

    const key = `${srvId}_${desc}_${anchura}_${altura}_${rin}`;

    if (!map.has(key)) {
      map.set(key, {
        key,
        servicio: d.servicio,
        tipo_servicio:
          d.servicio?.tipo_servicio || d.servicio?.tipoServicio || null,
        descripcion: d.descripcion,
        km_evento: d.km_evento,
        llanta_anchura: d.llanta_anchura,
        llanta_altura: d.llanta_altura,
        llanta_rin: d.llanta_rin,
        cotizaciones: [],
      });
    }

    map.get(key).cotizaciones.push(d);
  });

  return Array.from(map.values());
});

watch(
  () => conceptosAgrupados.value,
  () => {
    initSelectedQuotes();
  },
  { immediate: true }
);

const getTipoColor = (tipoNombre = "") => {
  const lower = (tipoNombre || "").toLowerCase();
  if (lower.includes("preventivo")) return "teal-7";
  if (lower.includes("correctivo")) return "deep-orange-7";
  if (lower.includes("llanta") || lower.includes("neum")) return "indigo-7";
  if (lower.includes("estét") || lower.includes("carrocer")) return "purple-7";
  return "primary";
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
  return veh.estatus?.nombre || "No definido";
};

const formatKm = (val) => {
  if (val === null || val === undefined || val === "") return "N/A";
  const num = Number(val);
  if (isNaN(num)) return val;
  return `${num.toLocaleString("es-MX")} km`;
};

const orderTotals = computed(() => {
  return detallesList.value.reduce(
    (acc, d) => {
      acc.subtotal += Number(d.subtotal || 0);
      acc.iva += Number(d.iva || 0);
      acc.total += Number(d.total || 0);
      return acc;
    },
    { subtotal: 0, iva: 0, total: 0 }
  );
});

const formatCurrency = (val) => {
  return Number(val || 0).toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  });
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

const isCotizacionVigente = (fechaStr) => {
  if (!fechaStr) return true;
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const parts = String(fechaStr).slice(0, 10).split("-");
  if (parts.length === 3) {
    const vigencia = new Date(
      Number(parts[0]),
      Number(parts[1]) - 1,
      Number(parts[2])
    );
    vigencia.setHours(23, 59, 59, 999);
    return vigencia.getTime() >= hoy.getTime();
  }
  return true;
};

const notificadosList = computed(() => {
  return Array.isArray(props.service?.notificados)
    ? props.service.notificados
    : [];
});

const notificadosSummary = computed(() => {
  let si = 0;
  let no = 0;
  let pendiente = 0;
  notificadosList.value.forEach((n) => {
    if (n?.vobo === true) si += 1;
    else if (n?.vobo === false) no += 1;
    else pendiente += 1;
  });
  return { si, no, pendiente };
});

const modificacionesList = computed(() => {
  return Array.isArray(props.service?.modificaciones)
    ? props.service.modificaciones
    : [];
});

const modificacionesPendientes = computed(() => {
  return modificacionesList.value.filter(
    (m) => m?.autorizado === null || m?.autorizado === undefined
  );
});

const modificacionesProcesadas = computed(() => {
  return modificacionesList.value.filter(
    (m) => m?.autorizado === true || m?.autorizado === false
  );
});

const modificacionesSummary = computed(() => {
  let pendiente = 0;
  let autorizada = 0;
  let rechazada = 0;
  modificacionesList.value.forEach((m) => {
    if (m?.autorizado === true) autorizada += 1;
    else if (m?.autorizado === false) rechazada += 1;
    else pendiente += 1;
  });
  return { pendiente, autorizada, rechazada };
});

const showAuthModModal = ref(false);
const selectedModificacion = ref(null);
const authModFormRef = ref(null);
const savingAuthMod = ref(false);
const authModForm = ref({
  autorizado: true,
  comentarios_autorizacion: "",
  aplicar_grupo: false,
});

const pendingSameGroupCount = computed(() => {
  const grp = selectedModificacion.value?.grupo_uuid;
  if (!grp) return 0;
  return modificacionesList.value.filter(
    (m) =>
      m.grupo_uuid === grp &&
      (m.autorizado === null || m.autorizado === undefined)
  ).length;
});

const openAuthModModal = (mod, autorizado) => {
  selectedModificacion.value = mod;
  authModForm.value = {
    autorizado: Boolean(autorizado),
    comentarios_autorizacion: "",
    aplicar_grupo: false,
  };
  showAuthModModal.value = true;
};

const submitAuthModificacion = async () => {
  if (!selectedModificacion.value?.id) return;
  if (authModFormRef.value) {
    const valid = await authModFormRef.value.validate();
    if (!valid) return;
  }
  const comentariosTrim = String(
    authModForm.value.comentarios_autorizacion || ""
  ).trim();
  if (!authModForm.value.autorizado && !comentariosTrim) {
    $q.notify({
      type: "warning",
      message: "Debe indicar el motivo cuando rechaza una modificación.",
      position: "top",
    });
    return;
  }

  savingAuthMod.value = true;
  try {
    const res = await sendRequest(
      "POST",
      {
        autorizado: authModForm.value.autorizado,
        comentarios_autorizacion: comentariosTrim || null,
        aplicar_grupo: authModForm.value.aplicar_grupo,
      },
      `/api/gasolina/modificaciones/${selectedModificacion.value.id}/autorizar`,
      ""
    );
    if (res) {
      showAuthModModal.value = false;
      emit("modificacion-updated", res);
    }
  } finally {
    savingAuthMod.value = false;
  }
};

const bitacoraList = computed(() => {
  const list = props.service?.bitacora || [];
  return [...list].sort((a, b) => {
    const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
    const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
    if (timeB !== timeA) return timeB - timeA;
    return (b.id || 0) - (a.id || 0);
  });
});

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

const fechaRequeridaMeta = computed(() => {
  if (!props.onlyGasolina || !props.service?.fecha_requerida) return null;
  const datePart = String(props.service.fecha_requerida).slice(0, 10);
  const parts = datePart.split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;

  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  target.setHours(0, 0, 0, 0);

  const estatusNombre = (props.service?.estatus?.nombre || "")
    .trim()
    .toLowerCase();
  if (estatusNombre === "dispersada" || estatusNombre === "no autorizado") {
    return null;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffDays = Math.round(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays < 0) {
    const absDays = Math.abs(diffDays);
    const labelElapsed = absDays === 1 ? "1 día" : `${absDays} días`;
    return {
      color: "negative",
      textColor: "text-negative",
      badgeIcon: "priority_high",
      label: `Vencida · Hace ${labelElapsed}`,
    };
  }

  if (diffDays === 0) {
    return {
      color: "deep-orange",
      textColor: "text-deep-orange-9",
      badgeIcon: "schedule",
      label: "Para hoy",
    };
  }

  if (diffDays === 1) {
    return {
      color: "amber-9",
      textColor: "text-amber-10",
      badgeIcon: "hourglass_top",
      label: "Para mañana",
    };
  }

  return {
    color: "blue-grey-6",
    textColor: "text-primary",
    badgeIcon: "event_available",
    label: `En ${diffDays} días`,
  };
});

const openPdf = (url) => {
  if (url) {
    window.open(url, "_blank");
  }
};
</script>

<style scoped>
.font-mono {
  font-family: monospace;
}
.border-grey {
  border: 1px dashed #b0bec5;
}
.border-concept {
  border-left: 4px solid var(--q-primary);
}
.border-top {
  border-top: 1px solid #e0e0e0;
}
.border-amber {
  border: 1px solid #ffe082;
}
.border-blue {
  border: 1px solid #90caf9;
}
.border-indigo {
  border: 1px solid #9fa8da;
}
.selected-quote-row {
  background-color: #e8f5e9 !important;
}
</style>
