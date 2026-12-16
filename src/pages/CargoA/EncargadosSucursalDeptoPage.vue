<template>
  <q-page padding>
    <div class="row items-center justify-between q-mb-md">
      <div>
        <div class="text-h6 text-primary text-weight-bold">
          Encargados de Sucursal - Departamento
        </div>
        <div class="text-caption text-grey-7">
          Administra las sucursales, sus departamentos y el empleado encargado
          de cada uno.
        </div>
      </div>
    </div>

    <encargados-sucursal-depto-index />
  </q-page>
</template>

<script setup>
import EncargadosSucursalDeptoIndex from "src/components/CargoA/EncargadosSucursalDeptoIndex.vue";
</script>
