<script setup>
import ManagedCollection from '../components/ManagedCollection.vue'
</script>

<template>
  <ManagedCollection kind="favorites" title="Saved items" description="Items you want to come back to later." empty="No saved items yet.">
    <router-link class="button-link" to="/">Browse listings</router-link>
  </ManagedCollection>
</template>
