document.addEventListener("DOMContentLoaded", () => {
  const links = document.querySelectorAll(".sidebar a");
  const pages = document.querySelectorAll(".page");

  links.forEach(link => {
    link.addEventListener("click", e => {
      e.preventDefault();

      // Remove active class from all links
      links.forEach(l => l.classList.remove("active"));

      // Hide all sections
      pages.forEach(p => p.classList.remove("active"));

      // Add active class to clicked link
      link.classList.add("active");

      // Show selected section
      const target = link.getAttribute("data-page");
      document.getElementById(target).classList.add("active");
    });
  });

  // "Add Employee" button navigates to Manage Users
  const addEmployeeBtn = document.querySelector(".btn-primary");
  if (addEmployeeBtn) {
    addEmployeeBtn.addEventListener("click", (e) => {
      e.preventDefault();
      // Simulate clicking the Manage Users link
      const manageUsersLink = document.querySelector('[data-page="manage-users"]');
      manageUsersLink.click();
    });
  }

  // set role bar widths from data-percent attributes
  const roleBars = document.querySelectorAll('.role-bar[data-percent]');
  roleBars.forEach(bar => {
    const p = parseInt(bar.getAttribute('data-percent') || '0', 10);
    bar.style.width = Math.min(Math.max(p, 0), 100) + '%';
  });

  // Initialize approvals filtering
  initApprovalsFilter();
});

// Pending Approvals Filtering - FIXED VERSION
function initApprovalsFilter() {
  const filterButtons = document.querySelectorAll('.filter-tab');
  const branchFilter = document.getElementById('branchFilter');
  
  // Hide all approval sections except "all" on load
  const allSections = document.querySelectorAll('.approval-section');
  allSections.forEach(section => {
    if (section.getAttribute('data-section') !== 'all') {
      section.style.display = 'none';
    } else {
      section.style.display = 'block';
    }
  });
  
  filterButtons.forEach(button => {
    button.addEventListener('click', () => {
      const filter = button.getAttribute('data-filter');
      
      // Hide all sections first
      allSections.forEach(section => {
        section.style.display = 'none';
      });
      
      // Show the selected section
      let targetSection = null;
      
      if (filter === 'all') {
        targetSection = document.querySelector('[data-section="all"]');
      } else {
        targetSection = document.querySelector(`[data-section="${filter}"]`);
      }
      
      if (targetSection) {
        targetSection.style.display = 'block';
        
        // Apply branch filtering if a branch is selected
        const branchId = branchFilter ? branchFilter.value : '';
        applyBranchFilter(targetSection, branchId);
      }
      
      // Update active button state
      filterButtons.forEach(btn => btn.classList.remove('active'));
      button.classList.add('active');
    });
  });
  
  // Branch filter listener
  if (branchFilter) {
    branchFilter.addEventListener('change', () => {
      const activeFilterButton = document.querySelector('.filter-tab.active');
      if (!activeFilterButton) return;
      
      const currentFilter = activeFilterButton.getAttribute('data-filter');
      let targetSection = null;
      
      if (currentFilter === 'all') {
        targetSection = document.querySelector('[data-section="all"]');
      } else {
        targetSection = document.querySelector(`[data-section="${currentFilter}"]`);
      }
      
      if (targetSection) {
        applyBranchFilter(targetSection, branchFilter.value);
      }
    });
  }
}

// Function to filter cards by branch - UPDATED to handle items without branch
function applyBranchFilter(section, branchId) {
  const cards = section.querySelectorAll('.approval-card');
  
  cards.forEach(card => {
    const cardBranch = card.getAttribute('data-branch');
    
    // Show card if:
    // 1. No branch filter selected (show all)
    // 2. Card's branch matches selected branch
    // 3. Card has __no_branch__ marker AND we're showing "All Branches" (empty branchId)
    if (!branchId || branchId === '') {
      // "All Branches" selected: show everything
      card.style.display = 'block';
    } else if (cardBranch === branchId) {
      // Specific branch selected and card matches: show
      card.style.display = 'block';
    } else if (cardBranch === '__no_branch__') {
      // Card has no branch assigned: hide for specific branch views
      card.style.display = 'none';
    } else {
      // Card's branch doesn't match: hide
      card.style.display = 'none';
    }
  });
  
  // Also hide empty categories
  const categories = section.querySelectorAll('.approval-category');
  categories.forEach(category => {
    const visibleCards = category.querySelectorAll('.approval-card:not([style*="none"])');
    if (visibleCards.length === 0) {
      category.style.display = 'none';
    } else {
      category.style.display = 'block';
    }
  });
}

// Initialize branch filtering on page load
document.addEventListener('DOMContentLoaded', function() {
  const branchFilter = document.getElementById('branchFilter');
  if (branchFilter) {
    // Apply initial branch filter if set
    if (branchFilter.value) {
      const activeSection = document.querySelector('.approval-section[style*="block"], .approval-section.active');
      if (activeSection) {
        applyBranchFilter(activeSection, branchFilter.value);
      }
    }
  }
});

// PO Details Modal Functions (keep your existing modal functions)
function viewPODetails(poId) {
    console.log('Loading details for PO:', poId);
    
    // Show modal with loading state
    const modal = document.getElementById('poDetailsModal');
    const modalContent = document.getElementById('poModalContent');
    
    if (!modal) {
        // If modal doesn't exist, create it
        createPODetailsModal();
        return;
    }
    
    modal.style.display = 'block';
    modalContent.innerHTML = `
        <div style="text-align: center; padding: 40px;">
            <i class="fas fa-spinner fa-spin" style="font-size: 24px; color: #3498db;"></i>
            <p>Loading purchase order details...</p>
        </div>
    `;
    
    // Load PO details via AJAX
    fetch(`/api/po-details/${poId}/`)
        .then(response => {
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            return response.json();
        })
        .then(data => {
            if (data.error) {
                throw new Error(data.error);
            }
            displayPODetails(data);
        })
        .catch(error => {
            console.error('Error loading PO details:', error);
            modalContent.innerHTML = `
                <div style="text-align: center; padding: 40px; color: #e74c3c;">
                    <i class="fas fa-exclamation-triangle" style="font-size: 48px; margin-bottom: 16px;"></i>
                    <h3>Error Loading Details</h3>
                    <p>${error.message}</p>
                    <button onclick="closePOModal()" class="btn btn-primary" style="margin-top: 16px;">Close</button>
                </div>
            `;
        });
}

function createPODetailsModal() {
    // Create modal HTML
    const modalHTML = `
        <div id="poDetailsModal" class="modal" style="display: none; position: fixed; z-index: 1000; left: 0; top: 0; width: 100%; height: 100%; background-color: rgba(0,0,0,0.5);">
            <div class="modal-content" style="background-color: #fefefe; margin: 5% auto; padding: 0; border: 1px solid #888; width: 80%; max-width: 800px; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.1);">
                <div class="modal-header" style="background: linear-gradient(135deg, #000000 0%, #464646 100%); color: white; padding: 20px; border-radius: 8px 8px 0 0;">
                    <h2 style="margin: 0; display: flex; align-items: center; gap: 10px;">
                        <i class="fas fa-file-invoice"></i>
                        <span id="modalTitle">Purchase Order Details</span>
                    </h2>
                    <span class="close" onclick="closePOModal()" style="color: white; float: right; font-size: 28px; font-weight: bold; cursor: pointer; line-height: 1;">&times;</span>
                </div>
                <div class="modal-body" style="padding: 20px; max-height: 70vh; overflow-y: auto;">
                    <div id="poModalContent">
                        <!-- Content will be loaded via AJAX -->
                    </div>
                </div>
                <div class="modal-footer" style="padding: 15px 20px; background: #f8f9fa; border-top: 1px solid #dee2e6; border-radius: 0 0 8px 8px; text-align: right;">
                    <button onclick="closePOModal()" class="btn btn-secondary" style="padding: 8px 16px;">Close</button>
                </div>
            </div>
        </div>
    `;
    
    // Add modal to body
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    
    // Call the function again now that modal exists
    setTimeout(() => viewPODetails(poId), 100);
}

function closePOModal() {
    const modal = document.getElementById('poDetailsModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function displayPODetails(data) {
    const modalContent = document.getElementById('poModalContent');
    const modalTitle = document.getElementById('modalTitle');
    
    modalTitle.textContent = `PO #${data.po_id} - ${data.supplier.name}`;
    
    // Format the details
    modalContent.innerHTML = `
        <div style="background: white; border-radius: 8px; overflow: hidden;">
            <!-- Header -->
            <div style="background: linear-gradient(135deg, #040405ff 0%, #141414ff 100%); color: white; padding: 20px;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                    <div>
                        <h1 style="margin: 0 0 10px 0; font-size: 24px;">PURCHASE ORDER</h1>
                        <p style="margin: 0; opacity: 0.9;">PO #${data.po_id}</p>
                    </div>
                    <div style="text-align: right;">
                        <p style="margin: 0 0 5px 0; opacity: 0.9;">Date: ${new Date(data.created_at).toLocaleDateString()}</p>
                        <p style="margin: 0; opacity: 0.9;">Status: <span class="status ${data.status.toLowerCase()}">${data.status}</span></p>
                    </div>
                </div>
            </div>
            
            <!-- Company and Supplier Info -->
            <div style="padding: 20px; border-bottom: 1px solid #eee;">
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                    <div>
                        <h3 style="margin: 0 0 10px 0; color: #2c3e50;">From</h3>
                        <p style="margin: 0 0 5px 0; font-weight: 600;">SOLERA Company</p>
                        <p style="margin: 0 0 5px 0; color: #666;">${data.branch.name}</p>
                        <p style="margin: 0; color: #666;">${data.branch.location || 'Main Office'}</p>
                    </div>
                    <div>
                        <h3 style="margin: 0 0 10px 0; color: #2c3e50;">Supplier</h3>
                        <p style="margin: 0 0 5px 0; font-weight: 600;">${data.supplier.name}</p>
                        <p style="margin: 0 0 5px 0; color: #666;">${data.supplier.contact_person || 'Contact: N/A'}</p>
                        <p style="margin: 0 0 5px 0; color: #666;">${data.supplier.email || 'Email: N/A'}</p>
                        <p style="margin: 0; color: #666;">${data.supplier.phone_number || 'Phone: N/A'}</p>
                    </div>
                </div>
            </div>
            
            <!-- PO Details -->
            <div style="padding: 20px; border-bottom: 1px solid #eee;">
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                    <div>
                        <h4 style="margin: 0 0 10px 0; color: #2c3e50;">Order Information</h4>
                        <p style="margin: 0 0 8px 0;"><strong>Created By:</strong> ${data.created_by.first_name} ${data.created_by.last_name}</p>
                        ${data.requisitions && data.requisitions.length > 0 ? `<p style="margin: 0 0 8px 0;"><strong>Requisitions:</strong> ${data.requisitions.map(r => `#${r.requisition_id}`).join(', ')}</p>` : ''}
                        ${data.expected_delivery_date ? `<p style="margin: 0 0 8px 0;"><strong>Expected Delivery:</strong> ${data.expected_delivery_date}</p>` : ''}
                    </div>
                    <div>
                        <h4 style="margin: 0 0 10px 0; color: #2c3e50;">Shipping & Payment</h4>
                        ${data.shipping_method ? `<p style="margin: 0 0 8px 0;"><strong>Shipping Method:</strong> ${data.shipping_method}</p>` : ''}
                        ${data.payment_terms ? `<p style="margin: 0 0 8px 0;"><strong>Payment Terms:</strong> ${data.payment_terms}</p>` : ''}
                        ${data.delivery_address ? `<p style="margin: 0 0 8px 0;"><strong>Delivery Address:</strong> ${data.delivery_address}</p>` : ''}
                    </div>
                </div>
            </div>
            
            <!-- Items Table -->
            <div style="padding: 20px;">
                <h4 style="margin: 0 0 15px 0; color: #2c3e50;">Order Items</h4>
                <div style="overflow-x: auto;">
                    <table style="width: 100%; border-collapse: collapse;">
                        <thead>
                            <tr style="background: #f8f9fa;">
                                <th style="padding: 12px; text-align: left; border-bottom: 2px solid #dee2e6;">Item</th>
                                <th style="padding: 12px; text-align: center; border-bottom: 2px solid #dee2e6;">Quantity</th>
                                <th style="padding: 12px; text-align: right; border-bottom: 2px solid #dee2e6;">Unit Cost</th>
                                <th style="padding: 12px; text-align: right; border-bottom: 2px solid #dee2e6;">Total Cost</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${data.items.map(item => `
                                <tr>
                                    <td style="padding: 12px; border-bottom: 1px solid #eee;">
                                        <div>
                                            <strong>${item.item.name}</strong>
                                            ${item.item.description ? `<br><small style="color: #666;">${item.item.description}</small>` : ''}
                                        </div>
                                    </td>
                                    <td style="padding: 12px; text-align: center; border-bottom: 1px solid #eee;">${item.quantity_ordered} ${item.item.unit || 'units'}</td>
                                    <td style="padding: 12px; text-align: right; border-bottom: 1px solid #eee;">$${parseFloat(item.unit_cost).toFixed(2)}</td>
                                    <td style="padding: 12px; text-align: right; border-bottom: 1px solid #eee;">$${parseFloat(item.total_cost).toFixed(2)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                        <tfoot>
                            <tr>
                                <td colspan="3" style="padding: 12px; text-align: right; font-weight: bold; border-top: 2px solid #dee2e6;">Total Amount:</td>
                                <td style="padding: 12px; text-align: right; font-weight: bold; font-size: 18px; color: #27ae60; border-top: 2px solid #dee2e6;">
                                    $${parseFloat(data.total_amount).toFixed(2)}
                                </td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
            
            <!-- Notes -->
            ${data.po_notes ? `
            <div style="padding: 20px; background: #f8f9fa; border-top: 1px solid #dee2e6;">
                <h4 style="margin: 0 0 10px 0; color: #2c3e50;">Notes</h4>
                <p style="margin: 0; color: #666;">${data.po_notes}</p>
            </div>
            ` : ''}
        </div>
    `;
}

// Close modal when clicking outside
window.onclick = function(event) {
    const poModal = document.getElementById('poDetailsModal');
    if (event.target === poModal) {
        closePOModal();
    }
}

// Receiving and Return Slip Modal Functions (keep these as they are)
function viewReceivingDetails(inspectionId) {
    console.log('Loading details for Receiving Inspection:', inspectionId);
    
    // Show modal with loading state
    const modal = document.getElementById('receivingDetailsModal');
    const modalContent = document.getElementById('receivingModalContent');
    
    modal.style.display = 'block';
    modalContent.innerHTML = `
        <div style="text-align: center; padding: 40px;">
            <i class="fas fa-spinner fa-spin" style="font-size: 24px; color: #3498db;"></i>
            <p>Loading receiving inspection details...</p>
        </div>
    `;
    
    // Load receiving details via AJAX
    fetch(`/api/receiving-details/${inspectionId}/`)
        .then(response => {
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            return response.json();
        })
        .then(data => {
            if (data.error) {
                throw new Error(data.error);
            }
            displayReceivingDetails(data);
        })
        .catch(error => {
            console.error('Error loading receiving details:', error);
            modalContent.innerHTML = `
                <div style="text-align: center; padding: 40px; color: #e74c3c;">
                    <i class="fas fa-exclamation-triangle" style="font-size: 48px; margin-bottom: 16px;"></i>
                    <h3>Error Loading Details</h3>
                    <p>${error.message}</p>
                    <button onclick="closeReceivingModal()" class="btn btn-primary" style="margin-top: 16px;">Close</button>
                </div>
            `;
        });
}

function viewReturnSlipDetails(returnSlipId) {
    console.log('Loading details for Return Slip:', returnSlipId);
    
    // Show modal with loading state
    const modal = document.getElementById('returnSlipDetailsModal');
    const modalContent = document.getElementById('returnSlipModalContent');
    
    modal.style.display = 'block';
    modalContent.innerHTML = `
        <div style="text-align: center; padding: 40px;">
            <i class="fas fa-spinner fa-spin" style="font-size: 24px; color: #3498db;"></i>
            <p>Loading return slip details...</p>
        </div>
    `;
    
    // Load return slip details via AJAX
    fetch(`/api/return-slip-details/${returnSlipId}/`)
        .then(response => {
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            return response.json();
        })
        .then(data => {
            if (data.error) {
                throw new Error(data.error);
            }
            displayReturnSlipDetails(data);
        })
        .catch(error => {
            console.error('Error loading return slip details:', error);
            modalContent.innerHTML = `
                <div style="text-align: center; padding: 40px; color: #e74c3c;">
                    <i class="fas fa-exclamation-triangle" style="font-size: 48px; margin-bottom: 16px;"></i>
                    <h3>Error Loading Details</h3>
                    <p>${error.message}</p>
                    <button onclick="closeReturnSlipModal()" class="btn btn-primary" style="margin-top: 16px;">Close</button>
                </div>
            `;
        });
}

function displayReceivingDetails(data) {
    const modalContent = document.getElementById('receivingModalContent');
    const modalTitle = document.getElementById('receivingModalTitle');
    
    modalTitle.textContent = `Receiving Inspection #${data.inspection_id} - PO #${data.purchase_order.po_id}`;
    
    // Format the receiving inspection details
    modalContent.innerHTML = `
        <div style="background: white; border-radius: 8px; overflow: hidden;">
            <!-- Header -->
            <div style="background: linear-gradient(135deg, #000000 0%, #464646 100%); color: white; padding: 20px;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                    <div>
                        <h1 style="margin: 0 0 10px 0; font-size: 24px;">RECEIVING INSPECTION</h1>
                        <p style="margin: 0; opacity: 0.9;">Inspection #${data.inspection_id}</p>
                    </div>
                    <div style="text-align: right;">
                        <p style="margin: 0 0 5px 0; opacity: 0.9;">Date: ${new Date(data.inspected_date).toLocaleDateString()}</p>
                        <p style="margin: 0; opacity: 0.9;">Status: <span class="status ${data.status.toLowerCase()}">${data.status}</span></p>
                    </div>
                </div>
            </div>
            
            <!-- Inspection Details -->
            <div style="padding: 20px; border-bottom: 1px solid #eee;">
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                    <div>
                        <h3 style="margin: 0 0 10px 0; color: #2c3e50;">Order Information</h3>
                        <p style="margin: 0 0 8px 0;"><strong>PO #:</strong> ${data.purchase_order.po_id}</p>
                        <p style="margin: 0 0 8px 0;"><strong>Supplier:</strong> ${data.purchase_order.supplier.name}</p>
                        <p style="margin: 0 0 8px 0;"><strong>Branch:</strong> ${data.purchase_order.branch.name}</p>
                    </div>
                    <div>
                        <h3 style="margin: 0 0 10px 0; color: #2c3e50;">Inspection Details</h3>
                        <p style="margin: 0 0 8px 0;"><strong>Inspected By:</strong> ${data.inspected_by.first_name} ${data.inspected_by.last_name}</p>
                        <p style="margin: 0 0 8px 0;"><strong>Total Items:</strong> ${data.items.length}</p>
                    </div>
                </div>
            </div>
            
            <!-- Items Table -->
            <div style="padding: 20px;">
                <h4 style="margin: 0 0 15px 0; color: #2c3e50;">Inspection Items</h4>
                <div style="overflow-x: auto;">
                    <table style="width: 100%; border-collapse: collapse;">
                        <thead>
                            <tr style="background: #f8f9fa;">
                                <th style="padding: 12px; text-align: left; border-bottom: 2px solid #dee2e6;">Item</th>
                                <th style="padding: 12px; text-align: center; border-bottom: 2px solid #dee2e6;">Ordered Qty</th>
                                <th style="padding: 12px; text-align: center; border-bottom: 2px solid #dee2e6;">Delivered Qty</th>
                                <th style="padding: 12px; text-align: center; border-bottom: 2px solid #dee2e6;">Accepted Qty</th>
                                <th style="padding: 12px; text-align: center; border-bottom: 2px solid #dee2e6;">Returned Qty</th>
                                <th style="padding: 12px; text-align: center; border-bottom: 2px solid #dee2e6;">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${data.items.map(item => `
                                <tr>
                                    <td style="padding: 12px; border-bottom: 1px solid #eee;">
                                        <div>
                                            <strong>${item.item_name}</strong>
                                        </div>
                                    </td>
                                    <td style="padding: 12px; text-align: center; border-bottom: 1px solid #eee;">${item.ordered_quantity}</td>
                                    <td style="padding: 12px; text-align: center; border-bottom: 1px solid #eee;">${item.delivered_quantity}</td>
                                    <td style="padding: 12px; text-align: center; border-bottom: 1px solid #eee;">
                                        <span style="color: ${item.accepted_quantity > 0 ? '#27ae60' : '#666'}">${item.accepted_quantity}</span>
                                    </td>
                                    <td style="padding: 12px; text-align: center; border-bottom: 1px solid #eee;">
                                        <span style="color: ${item.returned_quantity > 0 ? '#e74c3c' : '#666'}">${item.returned_quantity}</span>
                                    </td>
                                    <td style="padding: 12px; text-align: center; border-bottom: 1px solid #eee;">
                                        <span class="status ${item.status}">${item.status}</span>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
            
            <!-- Notes -->
            ${data.notes ? `
            <div style="padding: 20px; background: #f8f9fa; border-top: 1px solid #dee2e6;">
                <h4 style="margin: 0 0 10px 0; color: #2c3e50;">Inspection Notes</h4>
                <p style="margin: 0; color: #666;">${data.notes}</p>
            </div>
            ` : ''}
        </div>
    `;
}

function displayReturnSlipDetails(data) {
    const modalContent = document.getElementById('returnSlipModalContent');
    const modalTitle = document.getElementById('returnSlipModalTitle');
    
    modalTitle.textContent = `Return Slip #${data.return_slip_number} - PO #${data.purchase_order.po_id}`;
    
    // Format the return slip details
    modalContent.innerHTML = `
        <div style="background: white; border-radius: 8px; overflow: hidden;">
            <!-- Header -->
            <div style="background: linear-gradient(135deg, #000000 0%, #464646 100%); color: white; padding: 20px;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                    <div>
                        <h1 style="margin: 0 0 10px 0; font-size: 24px;">RETURN SLIP</h1>
                        <p style="margin: 0; opacity: 0.9;">Return #${data.return_slip_number}</p>
                    </div>
                    <div style="text-align: right;">
                        <p style="margin: 0 0 5px 0; opacity: 0.9;">Date: ${new Date(data.created_date).toLocaleDateString()}</p>
                        <p style="margin: 0; opacity: 0.9;">Status: <span class="status ${data.status.toLowerCase()}">${data.status}</span></p>
                    </div>
                </div>
            </div>
            
            <!-- Return Details -->
            <div style="padding: 20px; border-bottom: 1px solid #eee;">
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                    <div>
                        <h3 style="margin: 0 0 10px 0; color: #2c3e50;">Order Information</h3>
                        <p style="margin: 0 0 8px 0;"><strong>PO #:</strong> ${data.purchase_order.po_id}</p>
                        <p style="margin: 0 0 8px 0;"><strong>Supplier:</strong> ${data.purchase_order.supplier.name}</p>
                        <p style="margin: 0 0 8px 0;"><strong>Branch:</strong> ${data.purchase_order.branch.name}</p>
                    </div>
                    <div>
                        <h3 style="margin: 0 0 10px 0; color: #2c3e50;">Return Details</h3>
                        <p style="margin: 0 0 8px 0;"><strong>Created By:</strong> ${data.created_by.first_name} ${data.created_by.last_name}</p>
                        <p style="margin: 0 0 8px 0;"><strong>Total Items:</strong> ${data.items.length}</p>
                    </div>
                </div>
            </div>
            
            <!-- Return Reason -->
            ${data.reason ? `
            <div style="padding: 20px; border-bottom: 1px solid #eee;">
                <h4 style="margin: 0 0 10px 0; color: #2c3e50;">Return Reason</h4>
                <p style="margin: 0; color: #666;">${data.reason}</p>
            </div>
            ` : ''}
            
            <!-- Items Table -->
            <div style="padding: 20px;">
                <h4 style="margin: 0 0 15px 0; color: #2c3e50;">Return Items</h4>
                <div style="overflow-x: auto;">
                    <table style="width: 100%; border-collapse: collapse;">
                        <thead>
                            <tr style="background: #f8f9fa;">
                                <th style="padding: 12px; text-align: left; border-bottom: 2px solid #dee2e6;">Item</th>
                                <th style="padding: 12px; text-align: center; border-bottom: 2px solid #dee2e6;">Quantity</th>
                                <th style="padding: 12px; text-align: left; border-bottom: 2px solid #dee2e6;">Reason</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${data.items.map(item => `
                                <tr>
                                    <td style="padding: 12px; border-bottom: 1px solid #eee;">
                                        <div>
                                            <strong>${item.item_name}</strong>
                                        </div>
                                    </td>
                                    <td style="padding: 12px; text-align: center; border-bottom: 1px solid #eee;">${item.quantity}</td>
                                    <td style="padding: 12px; border-bottom: 1px solid #eee;">${item.reason}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

function closeReceivingModal() {
    const modal = document.getElementById('receivingDetailsModal');
    modal.style.display = 'none';
}

function closeReturnSlipModal() {
    const modal = document.getElementById('returnSlipDetailsModal');
    modal.style.display = 'none';
}

// Open requisition details modal (copy hidden details into global modal)
// Update the viewRequisitionDetails function to handle stock warnings
function viewRequisitionDetails(requisitionId) {
  try {
    // Find the card with this requisition ID - check all possible locations
    let card = null;
    
    // Check in the "all" section first
    card = document.querySelector(`.approval-section[data-section="all"] .approval-card[data-requisition-id="${requisitionId}"]`);
    
    // If not found, check specific sections
    if (!card) {
      card = document.querySelector(`.approval-section[data-section="requisitions_stock_in"] .approval-card[data-requisition-id="${requisitionId}"]`);
    }
    if (!card) {
      card = document.querySelector(`.approval-section[data-section="requisitions_stock_out"] .approval-card[data-requisition-id="${requisitionId}"]`);
    }
    
    if (!card) {
      console.error(`Card not found for requisition ID: ${requisitionId}`);
      return;
    }
    
    const details = card.querySelector('.details-html');
    const modal = document.getElementById('reqDetailsModal');
    const container = document.getElementById('reqModalContent');
    
    if (!details || !modal || !container) {
      console.error('Required elements not found');
      return;
    }

    // Copy content
    container.innerHTML = details.innerHTML;
    
    // Get requisition type for styling
    const requisitionType = card.getAttribute('data-type') || 'stock_in';
    
    // Update modal styling based on requisition type
    const modalHeader = modal.querySelector('.modal-content > div:first-child');
    if (modalHeader) {
      if (requisitionType === 'stock_out') {
        modalHeader.style.background = 'linear-gradient(135deg, #dc3545 0%, #a71d2a 100%)';
        
        // Add warning icon for stock out
        const title = modalHeader.querySelector('h2');
        if (title) {
          title.innerHTML = '<i class="fas fa-box-open"></i> Stock Out Requisition Details';
        }
      } else {
        modalHeader.style.background = 'linear-gradient(135deg, #28a745 0%, #1e7e34 100%)';
      }
    }
    
    modal.style.display = 'block';
    
    // Add event listeners to modal buttons
    const approveButton = container.querySelector('button[name="action"][value="approve"]');
    const rejectButton = container.querySelector('button[name="action"][value="reject"]');
    
    if (approveButton) {
      approveButton.addEventListener('click', function(e) {
        // Find if there are stock warnings in the modal
        const stockWarnings = container.querySelectorAll('span[style*="color: #dc3545"]');
        if (stockWarnings.length > 0) {
          if (!confirm('WARNING: Some items show insufficient stock. Approving may not deduct all items from inventory. Continue?')) {
            e.preventDefault();
          }
        }
      });
    }
    
    if (rejectButton) {
      rejectButton.addEventListener('click', function(e) {
        if (!confirm('Are you sure you want to reject this requisition?')) {
          e.preventDefault();
        }
      });
    }
    
  } catch (err) {
    console.error('viewRequisitionDetails error:', err);
  }
}

function closeReqModal() {
  const modal = document.getElementById('reqDetailsModal');
  if (modal) modal.style.display = 'none';
}

// Open item details modal (renamed)
function viewItemDetails(itemId) {
  try {
    const card = document.querySelector(`.approval-card[data-item-id="${itemId}"]`);
    if (!card) return;
    const details = card.querySelector('.details-html');
    const modal = document.getElementById('itemDetailsModal');
    const container = document.getElementById('itemModalContent');
    if (!details || !modal || !container) return;

    container.innerHTML = details.innerHTML;
    modal.style.display = 'block';
  } catch (err) {
    console.error('viewItemDetails error:', err);
  }
}
function closeItemModal() {
  const modal = document.getElementById('itemDetailsModal');
  if (modal) modal.style.display = 'none';
}

// Close modals when clicking outside
window.onclick = function(event) {
    const poModal = document.getElementById('poDetailsModal');
    if (event.target === poModal) {
        closePOModal();
    }
    
    const receivingModal = document.getElementById('receivingDetailsModal');
    if (event.target === receivingModal) {
        closeReceivingModal();
    }
    
    const returnSlipModal = document.getElementById('returnSlipDetailsModal');
    if (event.target === returnSlipModal) {
        closeReturnSlipModal();
    }

    const reqModal = document.getElementById('reqDetailsModal');
    if (event.target === reqModal) {
        closeReqModal();
    }

    const itemModal = document.getElementById('itemDetailsModal');
    if (event.target === itemModal) {
        closeItemModal();
    }
}

// NEW: Function to handle the updated section filtering with stock in/out
function handleFilterSelection(filter) {
  const allSections = document.querySelectorAll('.approval-section');
  
  // Hide all sections
  allSections.forEach(section => {
    section.style.display = 'none';
  });
  
  // Show the selected section
  let targetSection = null;
  
  if (filter === 'all') {
    targetSection = document.querySelector('[data-section="all"]');
  } else {
    // Handle the new stock in/out sections
    targetSection = document.querySelector(`[data-section="${filter}"]`);
  }
  
  if (targetSection) {
    targetSection.style.display = 'block';
    
    // Apply branch filtering if a branch is selected
    const branchFilter = document.getElementById('branchFilter');
    const branchId = branchFilter ? branchFilter.value : '';
    applyBranchFilter(targetSection, branchId);
  }
}