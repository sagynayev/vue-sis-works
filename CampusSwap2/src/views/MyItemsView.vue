<script setup>
import ManagedCollection from '../components/ManagedCollection.vue'
</script>

<template>
  <ManagedCollection kind="mine" title="My listings" description="Manage the items you share with other students." empty="You have no listings.">
    <router-link class="primary-link" to="/create">New listing</router-link>
  </ManagedCollection>
</template>
