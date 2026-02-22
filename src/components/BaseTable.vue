<template>
  <table class="base-table">
    <thead>
      <tr>
        <th v-if="selectable" class="checkbox-col">
          <input
            type="checkbox"
            v-model="selectAll"
            @change="toggleSelectAll"
            aria-label="select all"
          />
        </th>
        <th v-for="header in headers" :key="header.key">
          {{ header.label }}
        </th>
      </tr>
    </thead>

    <tbody>
      <tr v-if="rows.length === 0">
        <td :colspan="headers.length + (selectable ? 1 : 0)">
          No data available
        </td>
      </tr>

      <tr v-else v-for="row in rows" :key="row.id">
        <td v-if="selectable" class="checkbox-col">
          <input
            type="checkbox"
            v-model="selectedRows"
            :value="row.id"
            :aria-label="`select row ${row.id}`"
          />
        </td>
        <td v-for="header in headers" :key="header.key">
          {{ row[header.key] }}
        </td>
      </tr>
    </tbody>
  </table>
</template>

<script>
export default {
  name: "BaseTable",
  props: {
    headers: { type: Array, required: true },
    rows: { type: Array, required: true },
    selectable: { type: Boolean, default: false }
  },
  data() {
    return {
      selectedRows: [], // array of ids
      selectAll: false
    };
  },
  methods: {
    toggleSelectAll() {
      if (this.selectAll) {
        this.selectedRows = this.rows.map(r => r.id);
      } else {
        this.selectedRows = [];
      }
    },

    // internal uncheck method (bound to this component)
    _uncheckRow(id) {
      this.selectedRows = this.selectedRows.filter(rowId => rowId !== id);
    }
  },
  watch: {
    // newVal, oldVal to detect additions/removals
    selectedRows(newVal, oldVal = []) {
      // All selected row objects
      const allSelected = this.rows.filter(r => newVal.includes(r.id));

      // Determine added and removed ids (could be multiple e.g. select-all)
      const addedIds = newVal.filter(id => !oldVal.includes(id));
      const removedIds = oldVal.filter(id => !newVal.includes(id));

      // Convert to object arrays
      const newlySelected = this.rows.filter(r => addedIds.includes(r.id));
      const newlyUnselected = this.rows.filter(r => removedIds.includes(r.id));

      // Emit payload:
      // - allSelected: full selected objects
      // - newlySelected: array of newly selected objects (may be empty)
      // - newlyUnselected: array of newly unselected objects (may be empty)
      // - uncheckRow: function the parent can call to uncheck by id
      this.$emit("selection-change", {
        allSelected,
        newlySelected,
        newlyUnselected,
        uncheckRow: (id) => this._uncheckRow(id) // arrow wrapper preserves `this`
      });

      // Keep select-all checkbox in sync
      this.selectAll = newVal.length === this.rows.length;
    },

    // Reset selection when rows change
    rows() {
      this.selectedRows = [];
      this.selectAll = false;
    }
  }
};
</script>

<style scoped>
.base-table {
  width: 100%;
  border-collapse: collapse;
  margin: 20px 0;
  font-size: 14px;
  background-color: #fff;
  border: 1px solid #ddd;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
}

.base-table th,
.base-table td {
  padding: 12px 15px;
  text-align: left;
  border: 1px solid #ddd;
  vertical-align: middle;
}

.base-table th {
  background-color: #b9179b;
  color: white;
  font-weight: 600;
}

.base-table tbody tr:hover {
  background-color: #f9f9f9;
}

.checkbox-col {
  width: 56px;
  text-align: center;
}
</style>
