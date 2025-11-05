// Inventory management
class InventoryManager {
    constructor() {
        this.bindEvents();
    }

    bindEvents() {
        // Device management
        document.getElementById('btn-add-device').addEventListener('click', () => this.openAddDeviceModal());
        document.getElementById('btn-confirm-add-device').addEventListener('click', () => this.confirmAddDevice());
        document.getElementById('btn-export-csv').addEventListener('click', () => this.exportInventoryCSV());
        
        // Stock operations
        document.getElementById('btn-stock-in').addEventListener('click', () => this.processStockIn());
        document.getElementById('btn-clear-stockin').addEventListener('click', () => this.clearStockInForm());
        document.getElementById('btn-stock-out').addEventListener('click', () => this.processStockOut());
        document.getElementById('btn-clear-stockout').addEventListener('click', () => this.clearStockOutForm());
        
        // Search
        document.getElementById('search-inventory').addEventListener('input', () => this.renderInventoryTable());
    }

    renderInventoryTable() {
        const tbody = document.querySelector('#table-inventory tbody');
        const searchQuery = document.getElementById('search-inventory').value.toLowerCase();
        const inventory = window.app.getState().inventory;

        const filteredInventory = inventory.filter(item => 
            JSON.stringify(item).toLowerCase().includes(searchQuery)
        );

        tbody.innerHTML = '';

        filteredInventory.forEach(item => {
            const tr = document.createElement('tr');
            tr.className = 'table-row';
            tr.innerHTML = `
                <td>${item.id}</td>
                <td>${item.type}</td>
                <td>${item.model}</td>
                <td>${statusBadge(item.status)}</td>
                <td class="action">
                    <select onchange="inventoryManager.changeDeviceStatus('${item.id}', this.value)" class="status-select">
                        <option value="Available" ${item.status === 'Available' ? 'selected' : ''}>Available</option>
                        <option value="Issued" ${item.status === 'Issued' ? 'selected' : ''}>Issued</option>
                        <option value="Maintenance" ${item.status === 'Maintenance' ? 'selected' : ''}>Maintenance</option>
                    </select>
                    <button class="btn btn-secondary btn-small" onclick="inventoryManager.editDevice('${item.id}')">Edit</button>
                    <button class="btn btn-danger btn-small" onclick="inventoryManager.removeDevice('${item.id}')">Delete</button>
                </td>
            `;
            tbody.appendChild(tr);
        });

        // Update device count badge
        document.getElementById('total-devices-badge').textContent = `${inventory.length} devices`;
    }

    openAddDeviceModal() {
        if (!authManager.isAdmin()) {
            alert('Only administrators can add devices.');
            return;
        }
        
        document.getElementById('md-type').value = '';
        document.getElementById('md-model').value = '';
        document.getElementById('md-status').value = 'Available';
        window.app.showModal('modal-add-device');
    }

    confirmAddDevice() {
        const type = document.getElementById('md-type').value.trim();
        const model = document.getElementById('md-model').value.trim();
        const status = document.getElementById('md-status').value;

        if (!type || !model) {
            alert('Please fill type and model.');
            return;
        }

        const inventory = window.app.getState().inventory;
        const deviceId = 'D-' + Date.now();
        
        inventory.push({
            id: deviceId,
            type: type,
            model: model,
            status: status,
            created_at: new Date().toISOString()
        });

        saveSession('inventory', inventory);
        window.app.closeModal('modal-add-device');
        this.renderInventoryTable();
        showMessage('Device added successfully', 'success');
    }

    changeDeviceStatus(deviceId, newStatus) {
        const inventory = window.app.getState().inventory;
        const deviceIndex = inventory.findIndex(d => d.id === deviceId);
        
        if (deviceIndex !== -1) {
            inventory[deviceIndex].status = newStatus;
            saveSession('inventory', inventory);
            this.renderInventoryTable();
            showMessage('Device status updated', 'success');
        }
    }

    editDevice(deviceId) {
        const inventory = window.app.getState().inventory;
        const device = inventory.find(d => d.id === deviceId);
        
        if (device) {
            const newModel = prompt('Edit model name:', device.model);
            if (newModel !== null && newModel.trim() !== '') {
                device.model = newModel.trim();
                saveSession('inventory', inventory);
                this.renderInventoryTable();
                showMessage('Device updated', 'success');
            }
        }
    }

    removeDevice(deviceId) {
        if (!confirm('Are you sure you want to delete this device?')) return;

        const inventory = window.app.getState().inventory;
        const deviceIndex = inventory.findIndex(d => d.id === deviceId);
        
        if (deviceIndex !== -1) {
            inventory.splice(deviceIndex, 1);
            saveSession('inventory', inventory);
            this.renderInventoryTable();
            showMessage('Device removed', 'success');
        }
    }

    processStockIn() {
        if (!authManager.isAdmin()) {
            alert('Only administrators can process stock in.');
            return;
        }

        const deviceType = document.getElementById('stockin-device-type').value;
        const model = document.getElementById('stockin-model').value.trim();
        const quantity = parseInt(document.getElementById('stockin-quantity').value) || 1;
        const supplier = document.getElementById('stockin-supplier').value.trim();
        const notes = document.getElementById('stockin-notes').value.trim();

        if (!deviceType || !model || !supplier) {
            alert('Please fill device type, model, and supplier.');
            return;
        }

        const inventory = window.app.getState().inventory;
        
        // Add multiple devices
        for (let i = 0; i < quantity; i++) {
            const deviceId = 'D-' + Date.now() + '-' + i;
            inventory.push({
                id: deviceId,
                type: deviceType,
                model: model,
                status: 'Available',
                supplier: supplier,
                notes: notes,
                created_at: new Date().toISOString()
            });
        }

        saveSession('inventory', inventory);
        this.clearStockInForm();
        this.renderInventoryTable();
        showMessage(`Added ${quantity} ${deviceType}(s) to inventory`, 'success');
    }

    clearStockInForm() {
        document.getElementById('stockin-device-type').value = '';
        document.getElementById('stockin-model').value = '';
        document.getElementById('stockin-quantity').value = 1;
        document.getElementById('stockin-supplier').value = '';
        document.getElementById('stockin-notes').value = '';
    }

    processStockOut() {
        if (!authManager.isAdmin()) {
            alert('Only administrators can process stock out.');
            return;
        }

        const deviceType = document.getElementById('stockout-device-type').value;
        const model = document.getElementById('stockout-model').value.trim();
        const quantity = parseInt(document.getElementById('stockout-quantity').value) || 1;
        const reason = document.getElementById('stockout-reason').value;
        const notes = document.getElementById('stockout-notes').value.trim();

        if (!deviceType || !model) {
            alert('Please fill device type and model.');
            return;
        }

        const inventory = window.app.getState().inventory;
        const availableDevices = inventory.filter(d => 
            d.type === deviceType && 
            d.model === model && 
            d.status === 'Available'
        );

        if (availableDevices.length < quantity) {
            alert(`Only ${availableDevices.length} ${deviceType}(s) of model ${model} are available.`);
            return;
        }

        // Remove devices
        for (let i = 0; i < quantity; i++) {
            const deviceIndex = inventory.findIndex(d => 
                d.type === deviceType && 
                d.model === model && 
                d.status === 'Available'
            );
            
            if (deviceIndex !== -1) {
                inventory.splice(deviceIndex, 1);
            }
        }

        saveSession('inventory', inventory);
        this.clearStockOutForm();
        this.renderInventoryTable();
        showMessage(`Processed stock out for ${quantity} ${deviceType}(s)`, 'success');
    }

    clearStockOutForm() {
        document.getElementById('stockout-device-type').value = '';
        document.getElementById('stockout-model').value = '';
        document.getElementById('stockout-quantity').value = 1;
        document.getElementById('stockout-reason').value = 'Issued';
        document.getElementById('stockout-notes').value = '';
    }

    exportInventoryCSV() {
        const inventory = window.app.getState().inventory;
        const headers = ['Device ID', 'Type', 'Model', 'Status', 'Supplier', 'Created At'];
        const rows = inventory.map(item => [
            item.id,
            item.type,
            item.model,
            item.status,
            item.supplier || '',
            formatDate(item.created_at)
        ]);

        const csvContent = [headers, ...rows]
            .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `inventory-${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        
        showMessage('Inventory exported as CSV', 'success');
    }
}

// Initialize inventory manager
const inventoryManager = new InventoryManager();
window.inventoryManager = inventoryManager;