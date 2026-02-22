<template>
  <div class="main-content">
    <!-- Top-right button with count -->
    <div class="page-actions">
      <button
        class="action-btn"
        :disabled="selectedIlos.length === 0"
        @click="showDialog = true"
      >
        ILO QUEUE
        <span v-if="selectedIlos.length > 0" class="badge">
          {{ selectedIlos.length }}
        </span>
      </button>
    </div>

    <!-- Global error box (top-right) -->
    <div v-if="errorMessage" class="error-box">
      {{ errorMessage }}
    </div>

    <!-- Table -->
    <BaseTable
      :headers="headers"
      :rows="rows"
      selectable
      @selection-change="handleSelectionChange"
    />

    <!-- Dialog -->
    <div v-if="showDialog" class="dialog-backdrop">
      <div class="dialog-box">
        <!-- Close button top-right -->
        <button class="dialog-close-btn" @click="closeDialog">×</button>

        <h2>ILO QUEUE</h2>

        <!-- Selected rows table -->
        <table class="dialog-table" v-if="selectedIlos.length > 0">
          <thead>
            <tr>
              <th>ILO Number</th>
              <th>Source Location</th>
              <th>Destination Location</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="ilo in selectedIlos" :key="ilo.id">
              <td>{{ ilo.iloNumber }}</td>
              <td>{{ ilo.sourceLocName }}</td>
              <td>{{ ilo.destLocName }}</td>
            </tr>
          </tbody>
        </table>

        <p v-else class="no-selection">No ILO selected.</p>

        <!-- Footer with remarks + outward -->
        <div class="dialog-footer">
          <textarea
            v-model="remarks"
            placeholder="Enter remarks..."
            class="remarks-box"
          ></textarea>

          <button class="outward-btn" @click="submitOutward" :disabled="selectedIlos.length === 0">
            Outward
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import BaseTable from '@/components/BaseTable.vue';

export default {
  name: 'IloListData',
  components: { BaseTable },
  data() {
    return {
      headers: [
        { key: 'iloNumber', label: 'ILO Number' },
        { key: 'sourceLocName', label: 'Source Location' },
        { key: 'destLocName', label: 'Destination Location' }
      ],
      rows: [],
      selectedIlos: [],
      showDialog: false,
      remarks: "",
      errorMessage: ""
    };
  },
  mounted() {
    this.loadIlos();
  },
  methods: {
    // Fetch GraphQL ILOs (refetchable)
    loadIlos() {
      const query = `
        query {
          getAllIlos {
            id
            iloNumber
            sourceLocName
            destLocName
          }
        }
      `;

      fetch('http://localhost:9090/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      })
        .then((res) => res.json())
        .then((result) => {
          // defensive check
          if (result && result.data && Array.isArray(result.data.getAllIlos)) {
            this.rows = result.data.getAllIlos;
          } else {
            console.warn('Unexpected GraphQL response', result);
            this.rows = [];
          }
        })
        .catch((error) => {
          console.error("Error fetching ILOs:", error);
          this.errorMessage = "Failed to load ILOs";
          setTimeout(() => (this.errorMessage = ""), 3000);
        });
    },

    // Safe handler for selection-change emitted by BaseTable
    handleSelectionChange(payload) {
      // payload shape:
      // { allSelected: [], newlySelected: [], newlyUnselected: [], uncheckRow: fn }
      this.errorMessage = "";

      // defensive
      if (!payload) return;
      const all = Array.isArray(payload.allSelected) ? payload.allSelected : [];
      const added = Array.isArray(payload.newlySelected) ? payload.newlySelected : [];

      // If the change is only a deselection (no added items), accept new state
      if (added.length === 0) {
        this.selectedIlos = all;
        return;
      }

      // If no current selection, accept added
      if (this.selectedIlos.length === 0) {
        this.selectedIlos = all;
        return;
      }

      // Enforce same source location as first selected
      const currentSource = this.selectedIlos[0].sourceLocName;
      const invalidAdded = added.filter(a => a && a.sourceLocName !== currentSource);

      if (invalidAdded.length > 0) {
        // show error
        this.errorMessage = "Select ILOs with the same source location";
        setTimeout(() => (this.errorMessage = ""), 3000);

        // uncheck the invalid ones using the function supplied by child
        if (typeof payload.uncheckRow === 'function') {
          invalidAdded.forEach(i => {
            if (i && i.id != null) {
              payload.uncheckRow(i.id);
            }
          });
        }
        // keep selectedIlos unchanged — once child unchecks, it will emit again and we will sync
        return;
      }

      // All added are valid → accept full selection
      this.selectedIlos = all;
    },

    closeDialog() {
      this.showDialog = false;
    },

    submitOutward() {
      if (this.selectedIlos.length === 0) {
        this.errorMessage = "No ILO selected to outward.";
        setTimeout(() => (this.errorMessage = ""), 3000);
        return;
      }

      const payload = {
        remarks: this.remarks,
        ilos: this.selectedIlos.map(ilo => ilo.id)
      };

      fetch("http://localhost:9090/api/ilo_outward", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      })
        .then((res) => {
          if (!res.ok) return res.text().then(txt => { throw new Error(txt || 'Failed'); });
          return res.text();
        })
        .then((msg) => {
          // success
          // optionally show success message (use error box styling or alert)
          this.errorMessage = ""; // clear any previous error
          // refresh data
          this.loadIlos();

          // reset dialog state
          this.showDialog = false;
          this.remarks = "";
          this.selectedIlos = [];
          // optional small notification:
          console.log(msg);
          setTimeout(() => { this.errorMessage = "Outward successful"; setTimeout(()=> this.errorMessage="", 2000); }, 100);
        })
        .catch((err) => {
          console.error(err);
          this.errorMessage = err.message || "Error while outwarding ILOs";
          setTimeout(() => (this.errorMessage = ""), 4000);
        });
    }
  }
};
</script>

<style scoped>
.main-content {
  padding-top: 100px;
  max-width: 1100px;
  margin: 0 auto;
}

/* Button container */
.page-actions {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 10px;
}

/* Action Button */
.action-btn {
  position: relative;
  background-color: #b9179b;
  color: white;
  border: none;
  padding: 12px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  margin-top: 10px;
}
.action-btn:disabled {
  background-color: #b9179b;
  cursor: not-allowed;
}

/* Badge */
.badge {
  background: #9bd127;
  color: white;
  border-radius: 50%;
  padding: 3px 8px;
  font-size: 12px;
  margin-left: 8px;
  font-weight: bold;
}

/* Error box (top-right) */
.error-box {
  position: fixed;
  top: 20px;
  right: 20px;
  background: #ff4d4f;
  color: white;
  padding: 12px 18px;
  border-radius: 6px;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
  font-weight: 500;
  z-index: 3000;
  animation: fadeIn 0.18s ease-out;
}

/* Dialog */
.dialog-backdrop {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 2000;
}
.dialog-box {
  position: relative;
  background: white;
  padding: 20px;
  border-radius: 8px;
  min-width: 520px;
  max-width: 90%;
  max-height: 85vh;
  overflow: auto;
  box-shadow: 0 2px 10px rgba(0,0,0,0.2);
}

/* Close Button */
.dialog-close-btn {
  position: absolute;
  top: 10px;
  right: 10px;
  background: transparent;
  border: none;
  font-size: 22px;
  font-weight: bold;
  cursor: pointer;
  color: #b9179b;
}
.dialog-close-btn:hover {
  color: #9bd127;
}

/* Table */
.dialog-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 12px;
}
.dialog-table th,
.dialog-table td {
  border: 1px solid #ccc;
  padding: 8px 12px;
  text-align: left;
}
.dialog-table th {
  background-color: #b9179b;
  color: white;
  font-weight: 600;
}
.dialog-table tbody tr:hover {
  background-color: #f2f2f2;
}
.no-selection {
  margin: 12px 0;
  color: #666;
}

/* Footer */
.dialog-footer {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-top: 15px;
  gap: 10px;
}
.remarks-box {
  flex: 1;
  min-height: 60px;
  padding: 6px;
  border: 1px solid #ccc;
  border-radius: 4px;
  resize: vertical;
}
.outward-btn {
  background: #9bd127;
  color: white;
  border: none;
  padding: 10px 18px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
}
.outward-btn:hover {
  background: #7aa61e;
}

/* animation */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
