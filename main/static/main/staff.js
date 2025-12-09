// staff.js - Enhanced version with search-first approach and FIXED for multiple suppliers

// Supplier-items data (use json_script to ensure valid JSON)
const supplierItems = (function(){
  try{
    var el = document.getElementById('supplier_items_json');
    return el ? JSON.parse(el.textContent) : [];
  }catch(err){
    console.error('Failed to parse supplier_items JSON', err);
    return [];
  }
})();

// DEBUG: Log what was received
console.log(`Received ${supplierItems.length} supplier items from Django`);
if (supplierItems.length > 0) {
  console.log('First 5 supplier items:', supplierItems.slice(0, 5));
  
  // Check for multiple suppliers per item
  const itemsByItemId = {};
  supplierItems.forEach(si => {
    if (!itemsByItemId[si.item_id]) {
      itemsByItemId[si.item_id] = [];
    }
    itemsByItemId[si.item_id].push(si.supplier__name);
  });
  
  console.log('Items with multiple suppliers:');
  Object.keys(itemsByItemId).forEach(itemId => {
    if (itemsByItemId[itemId].length > 1) {
      console.log(`  Item ID ${itemId}: ${itemsByItemId[itemId].length} suppliers - ${itemsByItemId[itemId].join(', ')}`);
    }
  });
}

// Initialize item map with supplier info - FIXED: Create separate entries for each supplier-item combination
const itemMap = {};
const allCategories = new Set();

// Process supplier items - CREATE UNIQUE ENTRIES FOR EACH SUPPLIER-ITEM COMBINATION
supplierItems.forEach((si, index) => {
  // Use index to ensure uniqueness even if same supplier has same item multiple times (unlikely)
  const uniqueKey = `item_${si.item_id}_supplier_${si.supplier_id}_${index}`;
  
  itemMap[uniqueKey] = {
    item_id: si.item_id,
    name: si.item__name || 'Unknown Item',
    unit_cost: parseFloat(si.item__unit_cost || 0),
    unit: si.item__unit || '',
    category: si.item__category__name || '',
    stock_on_hand: si.stock_on_hand || 0,
    stock_display: si.stock_display || 'No stock for this branch',
    has_inventory: si.has_inventory || false,
    supplier_id: si.supplier_id || '',
    supplier_name: si.supplier__name || 'Unknown Supplier',
    // Keep original data for reference
    original_data: si
  };
  
  // Add category to set
  if (itemMap[uniqueKey].category) {
    allCategories.add(itemMap[uniqueKey].category);
  }
});

// Debug: Log what was processed
console.log(`Processed ${Object.keys(itemMap).length} unique supplier-item entries in itemMap`);
console.log(`Sample entries:`, Object.values(itemMap).slice(0, 3));

// Function to get all items (flattened array)
function getAllItems() {
  return Object.values(itemMap);
}

// Function to filter items based on search criteria
function filterItems(searchTerm = '', supplierId = '', category = '') {
  let items = getAllItems();
  
  if (searchTerm) {
    const term = searchTerm.toLowerCase();
    items = items.filter(item => 
      item.name.toLowerCase().includes(term) ||
      (item.category && item.category.toLowerCase().includes(term)) ||
      (item.unit && item.unit.toLowerCase().includes(term)) ||
      (item.supplier_name && item.supplier_name.toLowerCase().includes(term))
    );
  }
  
  if (supplierId) {
    items = items.filter(item => item.supplier_id == supplierId);
  }
  
  if (category) {
    items = items.filter(item => item.category === category);
  }
  
  return items;
}

// Function to populate category filter
function populateCategoryFilter(itemBox) {
  const categoryFilter = itemBox.querySelector('.category-filter-select');
  if (!categoryFilter) return;
  
  // Clear existing options except the first one
  while (categoryFilter.options.length > 1) {
    categoryFilter.remove(1);
  }
  
  // Add categories sorted alphabetically
  const sortedCategories = Array.from(allCategories).sort();
  sortedCategories.forEach(category => {
    if (category) {
      const option = document.createElement('option');
      option.value = category;
      option.textContent = category;
      categoryFilter.appendChild(option);
    }
  });
}

// Function to render items table - UPDATED to show supplier-specific rows
function renderItemsTable(items, itemBox) {
  const itemsTableBody = itemBox.querySelector('.items-table-body');
  const itemsNoResults = itemBox.querySelector('.items-no-results');
  const itemsLoading = itemBox.querySelector('.items-loading');
  
  if (!itemsTableBody) return;
  
  itemsTableBody.innerHTML = '';
  
  if (itemsLoading) itemsLoading.style.display = 'none';
  
  if (items && items.length > 0) {
    items.forEach((item, index) => {
      const stockDisplay = item.stock_display || 
        (item.stock_on_hand === 0 ? 'No stock' : item.stock_on_hand.toString());
      
      const stockCellClass = (item.stock_on_hand === 0 || item.stock_display?.includes('No stock')) ? 
        'no-stock' : 'has-stock';
      
      const row = document.createElement('tr');
      row.dataset.itemId = item.item_id;
      row.dataset.itemName = item.name;
      row.dataset.category = item.category || '';
      row.dataset.unit = item.unit || '';
      row.dataset.unitCost = item.unit_cost || 0;
      row.dataset.supplierId = item.supplier_id;
      row.dataset.supplierName = item.supplier_name;
      
      // Add unique identifier for this supplier-item combination
      row.dataset.uniqueKey = `item_${item.item_id}_supplier_${item.supplier_id}_${index}`;
      
      row.innerHTML = `
        <td style="padding: 8px; border-bottom: 1px solid #e0e0e0;">
          <strong>${item.name}</strong>
          ${item.supplier_name ? `<br><small style="color: #666; font-size: 0.85em;">Supplier: ${item.supplier_name}</small>` : ''}
        </td>
        <td style="padding: 8px; border-bottom: 1px solid #e0e0e0;">
          ${item.category || '—'}
        </td>
        <td style="padding: 8px; border-bottom: 1px solid #e0e0e0;">
          ${item.supplier_name || 'No Supplier'}
        </td>
        <td style="padding: 8px; border-bottom: 1px solid #e0e0e0;">
          ${item.unit || '—'}
        </td>
        <td style="padding: 8px; border-bottom: 1px solid #e0e0e0; text-align: right;">
          $${parseFloat(item.unit_cost || 0).toFixed(2)}
        </td>
        <td style="padding: 8px; border-bottom: 1px solid #e0e0e0; text-align: center; 
            ${stockCellClass === 'no-stock' ? 'color: #dc3545; font-style: italic;' : 'font-weight: bold;'}">
          ${stockDisplay}
        </td>
        <td style="padding: 8px; border-bottom: 1px solid #e0e0e0; text-align: center;">
          <button type="button" class="btn small select-item-btn" data-unique-key="${row.dataset.uniqueKey}">Select</button>
        </td>
      `;
      itemsTableBody.appendChild(row);
    });
    
    if (itemsNoResults) itemsNoResults.style.display = 'none';
  } else {
    if (itemsNoResults) {
      itemsNoResults.style.display = 'block';
      itemsNoResults.innerHTML = 'No items found. Try adjusting your search filters.';
    }
  }
}

// Function to load and display items with filters
function loadItemsWithFilters(itemBox) {
  const globalSearch = itemBox.querySelector('.global-items-search');
  const supplierFilter = itemBox.querySelector('.supplier-filter-select');
  const categoryFilter = itemBox.querySelector('.category-filter-select');
  const itemsLoading = itemBox.querySelector('.items-loading');
  
  if (itemsLoading) itemsLoading.style.display = 'block';
  
  // Get filter values
  const searchTerm = globalSearch ? globalSearch.value.trim() : '';
  const supplierId = supplierFilter ? supplierFilter.value : '';
  const category = categoryFilter ? categoryFilter.value : '';
  
  // Apply filters
  const filteredItems = filterItems(searchTerm, supplierId, category);
  
  // Render after a short delay to show loading state
  setTimeout(() => {
    renderItemsTable(filteredItems, itemBox);
  }, 300);
}

// Function to select an item - UPDATED to find item by unique key
function selectItem(itemBox, item) {
  const selectedItemDetails = itemBox.querySelector('.selected-item-details');
  const itemsTableContainer = itemBox.querySelector('.items-table-container');
  
  // Fill in the form fields
  itemBox.querySelector('.item-input').value = item.name;
  itemBox.querySelector('.item-id-hidden').value = item.item_id;
  itemBox.querySelector('.category-input').value = item.category || '';
  itemBox.querySelector('.category-hidden').value = item.category || '';
  itemBox.querySelector('.unit-input').value = item.unit || '';
  itemBox.querySelector('.unit-hidden').value = item.unit || '';
  itemBox.querySelector('.unit-cost-input').value = item.unit_cost || '';
  itemBox.querySelector('.supplier-input').value = item.supplier_name || '';
  itemBox.querySelector('.supplier-name-hidden').value = item.supplier_name || '';
  itemBox.querySelector('.supplier-id-hidden').value = item.supplier_id || '';
  
  // Calculate initial total
  calculateItemTotal(itemBox.querySelector('.quantity-input'));
  
  // Show selected item details and hide table
  if (selectedItemDetails) selectedItemDetails.style.display = 'block';
  if (itemsTableContainer) itemsTableContainer.style.display = 'none';
}

// Helper function to filter items table (for search within results)
function filterItemsTable(itemBox) {
  const searchInput = itemBox.querySelector('.items-search-input');
  const query = searchInput.value.trim().toLowerCase();
  const itemsTableBody = itemBox.querySelector('.items-table-body');
  
  if (!itemsTableBody) return;
  
  const rows = itemsTableBody.querySelectorAll('tr');
  let visibleCount = 0;
  
  rows.forEach(row => {
    const itemName = row.querySelector('td:first-child')?.textContent.toLowerCase() || '';
    const category = row.querySelector('td:nth-child(2)')?.textContent.toLowerCase() || '';
    const supplier = row.querySelector('td:nth-child(3)')?.textContent.toLowerCase() || '';
    const unit = row.querySelector('td:nth-child(4)')?.textContent.toLowerCase() || '';
    
    if (!query || 
        itemName.includes(query) || 
        category.includes(query) || 
        supplier.includes(query) || 
        unit.includes(query)) {
      row.style.display = '';
      visibleCount++;
    } else {
      row.style.display = 'none';
    }
  });
  
  // Show/hide no results message
  const noResults = itemBox.querySelector('.items-no-results');
  if (noResults) {
    noResults.style.display = visibleCount === 0 ? 'block' : 'none';
  }
}

// Helper function to show item table again (for change item)
function showItemTable(itemBox) {
  const selectedItemDetails = itemBox.querySelector('.selected-item-details');
  const itemsTableContainer = itemBox.querySelector('.items-table-container');
  
  if (selectedItemDetails) selectedItemDetails.style.display = 'none';
  if (itemsTableContainer) itemsTableContainer.style.display = 'block';
}

// Helper function to add a new item box
function addNewItemBox() {
  const itemsContainer = document.getElementById('reqItems');
  const itemBoxes = itemsContainer.querySelectorAll('.item-box');
  const firstItemBox = itemBoxes[0];
  const newItemBox = firstItemBox.cloneNode(true);
  
  // Clear values
  newItemBox.querySelectorAll('input').forEach(input => {
    if (input.type !== 'hidden') {
      input.value = input.type === 'number' ? (input.name.includes('quantity') ? 1 : 0) : '';
    }
  });
  
  newItemBox.querySelectorAll('textarea').forEach(textarea => {
    textarea.value = '';
  });
  
  // Reset filters
  const globalSearch = newItemBox.querySelector('.global-items-search');
  const supplierFilter = newItemBox.querySelector('.supplier-filter-select');
  const categoryFilter = newItemBox.querySelector('.category-filter-select');
  
  if (globalSearch) globalSearch.value = '';
  if (supplierFilter) supplierFilter.value = '';
  if (categoryFilter) categoryFilter.value = '';
  
  // Reset item table
  const itemsTableBody = newItemBox.querySelector('.items-table-body');
  if (itemsTableBody) itemsTableBody.innerHTML = '';
  
  const selectedItemDetails = newItemBox.querySelector('.selected-item-details');
  if (selectedItemDetails) selectedItemDetails.style.display = 'none';
  
  const itemsTableContainer = newItemBox.querySelector('.items-table-container');
  if (itemsTableContainer) itemsTableContainer.style.display = 'block';
  
  // Reset total cost
  newItemBox.querySelector('.total-cost').value = '0.00';
  
  itemsContainer.appendChild(newItemBox);
  
  // Populate category filter for new box
  populateCategoryFilter(newItemBox);
  
  // Load initial items
  loadItemsWithFilters(newItemBox);
  
  // Add remove button listener
  newItemBox.querySelector('.remove-item').addEventListener('click', function(e) {
    e.preventDefault();
    const itemsContainer = document.getElementById('reqItems');
    if (itemsContainer.querySelectorAll('.item-box').length > 1) {
      this.closest('.item-box').remove();
      calculateGrandTotal();
    } else {
      alert('You need at least one item in the requisition.');
    }
  });
  
  // Re-attach event listeners for the new item box
  attachItemBoxEventListeners(newItemBox);
  
  calculateGrandTotal();
  return newItemBox;
}

// Helper function to add new item box from existing supplier
function addNewItemBoxFromSupplier(sourceItemBox) {
  const supplierId = sourceItemBox.querySelector('.supplier-id-hidden').value;
  const supplierName = sourceItemBox.querySelector('.supplier-input').value;
  
  if (!supplierId) {
    alert('Please select an item first to copy its supplier.');
    return;
  }
  
  const newItemBox = addNewItemBox();
  
  // Set the supplier filter in the new box
  const supplierFilter = newItemBox.querySelector('.supplier-filter-select');
  if (supplierFilter) supplierFilter.value = supplierId;
  
  // Load items for this supplier
  loadItemsWithFilters(newItemBox);
}

// Helper function to calculate item total
function calculateItemTotal(input) {
  const itemBox = input.closest('.item-box');
  const quantity = parseFloat(itemBox.querySelector('.quantity-input').value) || 0;
  const unitCost = parseFloat(itemBox.querySelector('.unit-cost-input').value) || 0;
  const totalCost = quantity * unitCost;
  
  itemBox.querySelector('.total-cost').value = totalCost.toFixed(2);
}

// Helper function to calculate grand total
function calculateGrandTotal() {
  let grandTotal = 0;
  document.querySelectorAll('.total-cost').forEach(input => {
    grandTotal += parseFloat(input.value) || 0;
  });
  
  const grandTotalElement = document.getElementById('grandTotal');
  if (grandTotalElement) {
    grandTotalElement.textContent = `$${grandTotal.toFixed(2)}`;
  }
}

// Function to show summary modal
function showSummaryModal() {
  // Populate modal with form data
  const requesterName = document.querySelector('input[name="requester_name"]');
  const dateRequested = document.getElementById('date-requested');
  const prioritySelect = document.querySelector('select[name="priority_level"]');
  const titleInput = document.querySelector('input[name="title"]');
  const dateNeeded = document.querySelector('input[name="needed_by"]');
  const typeSelect = document.querySelector('select[name="type"]');
  
  if (requesterName) document.getElementById('summary-requester').textContent = requesterName.value;
  if (dateRequested) document.getElementById('summary-date-requested').textContent = dateRequested.value;
  if (prioritySelect) document.getElementById('summary-priority').textContent = prioritySelect.options[prioritySelect.selectedIndex].text;
  if (titleInput) document.getElementById('summary-title').textContent = titleInput.value || 'No title provided';
  if (dateNeeded) document.getElementById('summary-date-needed').textContent = dateNeeded.value;
  if (typeSelect) document.getElementById('summary-type').textContent = typeSelect.options[typeSelect.selectedIndex].text;
  
  // Populate items
  const summaryItems = document.getElementById('summary-items');
  if (summaryItems) {
    summaryItems.innerHTML = '';
    
    // Add header
    const headerRow = document.createElement('div');
    headerRow.className = 'summary-item-row header';
    headerRow.innerHTML = `
      <div><strong>Item</strong></div>
      <div><strong>Quantity</strong></div>
      <div><strong>Supplier</strong></div>
      <div><strong>Total</strong></div>
    `;
    summaryItems.appendChild(headerRow);
    
    // Add items
    let totalCost = 0;
    let hasValidItems = false;
    
    document.querySelectorAll('.item-box').forEach(itemBox => {
      const itemIdEl = itemBox.querySelector('.item-id-hidden');
      const itemNameEl = itemBox.querySelector('.item-input');
      const quantityEl = itemBox.querySelector('.quantity-input');
      const supplierEl = itemBox.querySelector('.supplier-input');
      const totalCostEl = itemBox.querySelector('.total-cost');
      
      const itemId = itemIdEl ? itemIdEl.value.trim() : '';
      const itemName = itemNameEl ? itemNameEl.value : 'No item selected';
      const quantity = quantityEl ? quantityEl.value : '0';
      const supplier = supplierEl ? supplierEl.value : 'No supplier';
      const itemTotal = totalCostEl ? parseFloat(totalCostEl.value).toFixed(2) : '0.00';
      
      // Only show items that have been selected
      if (itemId && quantity && parseFloat(quantity) > 0) {
        hasValidItems = true;
        totalCost += parseFloat(itemTotal);
        
        const itemRow = document.createElement('div');
        itemRow.className = 'summary-item-row';
        itemRow.innerHTML = `
          <div>${itemName}</div>
          <div>${quantity}</div>
          <div>${supplier}</div>
          <div>$${itemTotal}</div>
        `;
        summaryItems.appendChild(itemRow);
      }
    });
    
    // Show warning if no valid items
    if (!hasValidItems) {
      const warningRow = document.createElement('div');
      warningRow.className = 'summary-item-row';
      warningRow.style.color = '#dc3545';
      warningRow.style.fontWeight = 'bold';
      warningRow.innerHTML = `<div colspan="4" style="text-align: center;">No valid items selected. Please add at least one item.</div>`;
      summaryItems.appendChild(warningRow);
    }
    
    document.getElementById('summary-total-cost').textContent = `$${totalCost.toFixed(2)}`;
    
    // Show modal only if there are valid items
    if (hasValidItems) {
      document.getElementById('summaryModal').style.display = 'block';
    } else {
      alert('Please add at least one valid item to the requisition before submitting.');
    }
  }
}

// Function to validate requisition form
function validateRequisitionForm() {
  // Check title
  const titleInput = document.querySelector('input[name="title"]');
  if (!titleInput || !titleInput.value.trim()) {
    alert('Please enter a requisition title.');
    titleInput.focus();
    return false;
  }
  
  // Check description
  const descriptionInput = document.querySelector('textarea[name="description"]');
  if (!descriptionInput || !descriptionInput.value.trim()) {
    alert('Please enter a requisition description.');
    descriptionInput.focus();
    return false;
  }
  
  // Check date needed
  const neededByInput = document.querySelector('input[name="needed_by"]');
  if (!neededByInput || !neededByInput.value) {
    alert('Please select a date needed.');
    neededByInput.focus();
    return false;
  }
  
  // Check priority level
  const prioritySelect = document.querySelector('select[name="priority_level"]');
  if (!prioritySelect || !prioritySelect.value) {
    alert('Please select a priority level.');
    prioritySelect.focus();
    return false;
  }
  
  // Check requisition type
  const typeSelect = document.querySelector('select[name="type"]');
  if (!typeSelect || !typeSelect.value) {
    alert('Please select a requisition type.');
    typeSelect.focus();
    return false;
  }
  
  // Check if at least one item is selected with quantity > 0
  let hasValidItems = false;
  document.querySelectorAll('.item-box').forEach(box => {
    const itemIdEl = box.querySelector('.item-id-hidden');
    const qtyEl = box.querySelector('.quantity-input');
    const itemId = itemIdEl ? itemIdEl.value.trim() : '';
    const quantity = qtyEl ? parseFloat(qtyEl.value) : 0;
    
    if (itemId && quantity && quantity > 0) {
      hasValidItems = true;
    }
  });
  
  if (!hasValidItems) {
    alert('Please add at least one item to the requisition with quantity greater than 0.');
    return false;
  }
  
  return true;
}

// Function to attach event listeners to an item box
function attachItemBoxEventListeners(itemBox) {
  // Apply filters button
  const applyFiltersBtn = itemBox.querySelector('.apply-filters-btn');
  if (applyFiltersBtn) {
    applyFiltersBtn.addEventListener('click', function() {
      loadItemsWithFilters(itemBox);
    });
  }
  
  // Filter items button (search within results)
  const filterItemsBtn = itemBox.querySelector('.filter-items-btn');
  if (filterItemsBtn) {
    filterItemsBtn.addEventListener('click', function() {
      filterItemsTable(itemBox);
    });
  }
  
  // Add another item box from table view
  const addAnotherItemBtn = itemBox.querySelector('.add-another-item-btn');
  if (addAnotherItemBtn) {
    addAnotherItemBtn.addEventListener('click', function() {
      addNewItemBoxFromSupplier(itemBox);
    });
  }
  
  // Add another item from selected item view
  const addAnotherFromSupplierBtn = itemBox.querySelector('.add-another-from-supplier-btn');
  if (addAnotherFromSupplierBtn) {
    addAnotherFromSupplierBtn.addEventListener('click', function() {
      addNewItemBoxFromSupplier(itemBox);
    });
  }
  
  // Change item button
  const changeItemBtn = itemBox.querySelector('.change-item-btn');
  if (changeItemBtn) {
    changeItemBtn.addEventListener('click', function() {
      showItemTable(itemBox);
    });
  }
  
  // Global search input with debouncing
  const globalSearch = itemBox.querySelector('.global-items-search');
  if (globalSearch) {
    globalSearch.addEventListener('input', function(e) {
      clearTimeout(window.searchTimeout);
      window.searchTimeout = setTimeout(() => {
        loadItemsWithFilters(itemBox);
      }, 300);
    });
    
    globalSearch.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        loadItemsWithFilters(itemBox);
      }
    });
  }
  
  // Search within results input
  const itemsSearchInput = itemBox.querySelector('.items-search-input');
  if (itemsSearchInput) {
    itemsSearchInput.addEventListener('input', function() {
      filterItemsTable(itemBox);
    });
    
    itemsSearchInput.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        filterItemsTable(itemBox);
      }
    });
  }
  
  // Filter select changes
  const supplierFilter = itemBox.querySelector('.supplier-filter-select');
  const categoryFilter = itemBox.querySelector('.category-filter-select');
  
  if (supplierFilter) {
    supplierFilter.addEventListener('change', function() {
      loadItemsWithFilters(itemBox);
    });
  }
  
  if (categoryFilter) {
    categoryFilter.addEventListener('change', function() {
      loadItemsWithFilters(itemBox);
    });
  }
}

// Main initialization
document.addEventListener('DOMContentLoaded', function() {
  // Set current date
  const now = new Date();
  const formattedDate = now.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  const dateField = document.getElementById('date-requested');
  if (dateField) dateField.value = formattedDate;
  
  // Calculate total costs when quantity changes
  document.addEventListener('input', function(e) {
    if (e.target.classList.contains('quantity-input')) {
      calculateItemTotal(e.target);
      calculateGrandTotal();
    }
  });
  
  // Handle item selection from table - UPDATED to use uniqueKey
  document.addEventListener('click', function(e) {
    if (e.target.classList.contains('select-item-btn')) {
      const itemBox = e.target.closest('.item-box');
      const row = e.target.closest('tr');
      const uniqueKey = e.target.getAttribute('data-unique-key');
      
      if (row && uniqueKey) {
        // Find the item in our itemMap using the unique key
        const item = itemMap[uniqueKey];
        if (item) {
          selectItem(itemBox, item);
        } else {
          // Fallback to row data
          selectItem(itemBox, {
            item_id: row.dataset.itemId,
            name: row.dataset.itemName,
            category: row.dataset.category,
            unit: row.dataset.unit,
            unit_cost: row.dataset.unitCost,
            supplier_id: row.dataset.supplierId,
            supplier_name: row.dataset.supplierName
          });
        }
      }
    }
  });
  
  // Add new item box button
  const addItemBtn = document.getElementById('addItem');
  if (addItemBtn) {
    addItemBtn.addEventListener('click', function() {
      addNewItemBox();
    });
  }
  
  // Remove item event listeners for initial boxes
  document.querySelectorAll('.remove-item').forEach(button => {
    button.addEventListener('click', function(e) {
      e.preventDefault();
      const itemsContainer = document.getElementById('reqItems');
      if (itemsContainer.querySelectorAll('.item-box').length > 1) {
        this.closest('.item-box').remove();
        calculateGrandTotal();
      } else {
        alert('You need at least one item in the requisition.');
      }
    });
  });
  
  // Form submission
  const requisitionForm = document.getElementById('requisitionForm');
  if (requisitionForm) {
    requisitionForm.addEventListener('submit', function(e) {
      e.preventDefault();
      
      if (!validateRequisitionForm()) {
        return;
      }
      
      showSummaryModal();
    });
  }
  
  // Modal functionality
  const modal = document.getElementById('summaryModal');
  const closeBtn = modal?.querySelector('.close');
  const editBtn = document.getElementById('editRequisition');
  const confirmBtn = document.getElementById('confirmSubmit');
  
  if (closeBtn) {
    closeBtn.addEventListener('click', function() {
      modal.style.display = 'none';
    });
  }
  
  if (editBtn) {
    editBtn.addEventListener('click', function() {
      modal.style.display = 'none';
    });
  }
  
  if (confirmBtn) {
    confirmBtn.addEventListener('click', function handleConfirmClick() {
      if (confirmBtn.dataset.submitted === '1') return;
      confirmBtn.dataset.submitted = '1';
      
      confirmBtn.textContent = 'Submitting...';
      confirmBtn.disabled = true;
      
      const form = document.getElementById('requisitionForm');
      if (form) {
        let hiddenFlag = form.querySelector('input[name="client_submit_flag"]');
        if (!hiddenFlag) {
          hiddenFlag = document.createElement('input');
          hiddenFlag.type = 'hidden';
          hiddenFlag.name = 'client_submit_flag';
          hiddenFlag.value = '1';
          form.appendChild(hiddenFlag);
        }
        
        form.submit();
      } else {
        confirmBtn.disabled = false;
        confirmBtn.dataset.submitted = '0';
        confirmBtn.textContent = 'Confirm Submission';
        alert('Form not found; cannot submit.');
      }
    });
  }
  
  // Initialize existing item boxes
  document.querySelectorAll('.item-box').forEach(box => {
    // Populate category filter
    populateCategoryFilter(box);
    
    // Attach event listeners
    attachItemBoxEventListeners(box);
    
    // Load initial items
    loadItemsWithFilters(box);
  });
});

// Debug function to check item structure
function debugItemStructure() {
  console.log('=== DEBUG: Item Structure ===');
  console.log('Total items in itemMap:', Object.keys(itemMap).length);
  
  // Group by item name
  const itemsByName = {};
  Object.values(itemMap).forEach(item => {
    if (!itemsByName[item.name]) {
      itemsByName[item.name] = [];
    }
    itemsByName[item.name].push({
      supplier: item.supplier_name,
      supplier_id: item.supplier_id,
      unit_cost: item.unit_cost
    });
  });
  
  console.log('Items grouped by name:');
  Object.keys(itemsByName).forEach(name => {
    console.log(`  ${name}: ${itemsByName[name].length} suppliers`);
    itemsByName[name].forEach(supplier => {
      console.log(`    - ${supplier.supplier} (ID: ${supplier.supplier_id}) - $${supplier.unit_cost}`);
    });
  });
  console.log('=== END DEBUG ===');
}

// Call debug on load
setTimeout(debugItemStructure, 1000);