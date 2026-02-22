<template>
  <header class="app-header">
    <h1>Bridge</h1>
  </header>
</template>

<script>
export default {
  name: "AppHeader"
}
</script>

<style scoped>
.app-header {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  background-color:  #b9179b;
  color: white;
  padding: 15px 20px;
  text-align: center;
  font-size: 1.5rem;
  font-weight: 600;
  box-shadow: 0 2px 6px rgba(0,0,0,0.2);
  z-index: 1000;
}
</style>
