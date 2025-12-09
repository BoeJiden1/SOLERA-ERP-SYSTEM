from django.shortcuts import render, redirect, get_object_or_404
from django.contrib import messages
from django.utils import timezone
from main.models import Employee, Requisition, RequisitionItem, Item, SupplierItem, Inventory
from django.db.models import Exists, OuterRef, Q
import logging

logger = logging.getLogger(__name__)

def create_requisition(request):
    if request.method == 'POST':
        try:
            # Get employee from session
            employee_id = request.session.get('employee_id')
            if not employee_id:
                messages.error(request, 'Please log in to create a requisition.')
                print("No employee ID in session. Redirecting to login.")
                return redirect('login')
                
            employee = Employee.objects.get(employee_id=employee_id)
            print(f"Employee: {employee.first_name} {employee.last_name} (ID: {employee_id})")

            # Extract form data
            title = request.POST.get('title', '').strip()
            description = request.POST.get('description', '').strip()
            priority_level = request.POST.get('priority_level', '').strip()
            needed_by = request.POST.get('needed_by')
            requisition_type = request.POST.get('type', 'IN')

            print(f"Form Data - Title: {title}, Description: {description}, Priority: {priority_level}, Needed by: {needed_by}, Type: {requisition_type}")

            # Validate required fields
            if not title or not description or not needed_by or not priority_level:
                messages.error(request, 'All required fields must be filled.')
                print("Validation failed. Missing required fields.")
                return redirect('staff_dashboard')
            
            # ============================================
            # VALIDATE DATE FORMAT
            # ============================================
            try:
                # Parse the date to ensure it's valid
                from datetime import datetime
                parsed_date = datetime.strptime(needed_by, '%Y-%m-%d').date()
                
                # Also check if date is in the future
                today = timezone.now().date()
                if parsed_date < today:
                    messages.warning(request, 'Date needed is in the past. The requisition will still be created.')
                    print(f"Date warning: {parsed_date} is in the past, but allowing submission.")
                    
            except ValueError as e:
                messages.error(request, f'Invalid date format. Please use YYYY-MM-DD format. Error: {str(e)}')
                print(f"Invalid date format: {needed_by} - Error: {e}")
                return redirect('staff_dashboard')
            
            # ============================================
            # CREATE REQUISITION RECORD
            # ============================================
            requisition = Requisition.objects.create(
                branch=employee.branch,
                requested_by=employee,
                title=title,
                remarks=description,
                priority_level=priority_level,
                needed_by=needed_by,
                requisition_type=requisition_type,
                status='Pending',
                created_at=timezone.now(),
                total_cost=0.00
            )
            print(f"Requisition created with ID: {requisition.requisition_id}")

            # Extract item details
            item_ids = request.POST.getlist('item_id[]')
            quantities = request.POST.getlist('quantity[]')
            specifications = request.POST.getlist('specifications[]')
            unit_costs = request.POST.getlist('unit_cost[]')
            supplier_ids = request.POST.getlist('supplier_id[]')

            print(f"Items received: {item_ids}")
            items_created = 0
            total_cost = 0.0
            
            for i in range(len(item_ids)):
                item_id = item_ids[i]
                quantity = quantities[i] if i < len(quantities) else '0'
                supplier_id = supplier_ids[i] if i < len(supplier_ids) else None

                if not item_id or not quantity or int(quantity) <= 0:
                    print(f"Skipping invalid item at index {i}: item_id={item_id}, quantity={quantity}")
                    continue  # Skip invalid items

                try:
                    item = Item.objects.get(item_id=item_id)
                    supplier = None
                    unit_cost = float(item.unit_cost or 0)

                    quantity_int = int(quantity)
                    
                    # DEBUG LOG
                    print(f"DEBUG: Processing item {item.name} (ID: {item_id}), quantity: {quantity_int}, requisition type: {requisition_type}")
                    
                    # --- CORRECTED STOCK VALIDATION ---
                    if requisition_type == 'OUT':  # Only check stock for Stock Out requisitions
                        inventory = item.inventories.filter(branch=employee.branch).first()
                        stock_on_hand = inventory.stock_on_hand if inventory else 0
                        
                        print(f"DEBUG: OUT requisition - checking stock. Stock on hand: {stock_on_hand}, requested: {quantity_int}")

                        if quantity_int > stock_on_hand:
                            messages.warning(
                                request,
                                f"Cannot request {quantity_int} of {item.name} for Stock Out - only {stock_on_hand} available in inventory. Skipping item."
                            )
                            print(f"Skipping {item.name}: requested {quantity_int}, stock {stock_on_hand} - OUT requisition")
                            continue
                        else:
                            print(f"DEBUG: Stock check passed for OUT requisition")
                    else:
                        # For IN requisitions, no stock check needed (can request even with 0 stock)
                        print(f"DEBUG: IN requisition - no stock check needed for {item.name}")
                    
                    # --- END STOCK VALIDATION ---
                    
                    # Find supplier for this item
                    if supplier_id:
                        try:
                            supplier_item = SupplierItem.objects.get(
                                supplier_id=supplier_id,
                                item=item,
                                is_active=True
                            )
                            supplier = supplier_item.supplier
                            unit_cost = float(supplier_item.unit_cost)
                            print(f"DEBUG: Using specific supplier {supplier.name} for item {item.name}")
                        except SupplierItem.DoesNotExist:
                            messages.warning(
                                request,
                                f"Supplier with ID {supplier_id} does not supply item '{item.name}'. Using default supplier."
                            )
                            print(f"Supplier with ID {supplier_id} does not supply item '{item.name}' - looking for alternative")
                            supplier_item = SupplierItem.objects.filter(item=item, is_active=True).first()
                            if supplier_item:
                                supplier = supplier_item.supplier
                                unit_cost = float(supplier_item.unit_cost)
                                print(f"DEBUG: Using alternative supplier {supplier.name}")
                    else:
                        # No specific supplier selected, find the first active supplier for this item
                        supplier_item = SupplierItem.objects.filter(item=item, is_active=True).first()
                        if supplier_item:
                            supplier = supplier_item.supplier
                            unit_cost = float(supplier_item.unit_cost)
                            print(f"DEBUG: Using default supplier {supplier.name}")
                        else:
                            print(f"DEBUG: No active supplier found for item {item.name}")

                    # Override unit cost if provided in form (optional)
                    if i < len(unit_costs) and unit_costs[i]:
                        try:
                            unit_cost = float(unit_costs[i])
                            print(f"DEBUG: Using form-provided unit cost: {unit_cost}")
                        except ValueError:
                            print(f"DEBUG: Invalid unit cost provided, using supplier/item unit cost")

                    # Calculate item total
                    item_total_cost = unit_cost * quantity_int
                    total_cost += item_total_cost

                    # Create RequisitionItem
                    RequisitionItem.objects.create(
                        requisition=requisition,
                        item=item,
                        supplier=supplier,
                        quantity_requested=quantity_int,
                        remarks=specifications[i] if i < len(specifications) else ''
                    )

                    print(f"Added Item - ID: {item.item_id}, Name: {item.name}, Quantity: {quantity_int}, Supplier: {supplier.name if supplier else 'None'}, Unit cost: {unit_cost}, Total cost: {item_total_cost}")
                    items_created += 1

                except Item.DoesNotExist:
                    messages.warning(request, f'Item with ID {item_id} not found.')
                    print(f"Item with ID {item_id} not found. Skipping.")
                    continue
                except ValueError as e:
                    messages.warning(request, f'Invalid quantity for item: {e}')
                    print(f"Invalid quantity for item at index {i}: {e}")
                    continue
                except Exception as e:
                    print(f"Error processing item {item_id}: {str(e)}")
                    continue
            
            # Check if any valid items were added
            if items_created == 0:
                requisition.delete()
                messages.error(request, 'No valid items were added to the requisition.')
                print("No valid items were added. Requisition deleted.")
                return redirect('staff_dashboard')
            
            # Update total cost
            requisition.total_cost = total_cost
            requisition.save()
            print(f"Requisition total cost updated: {total_cost}")
            print(f"Requisition type: {requisition_type}")
            print(f"Total items created: {items_created}")

            messages.success(
                request,
                f'Requisition #{requisition.requisition_id} submitted successfully with {items_created} items! Total cost: ${total_cost:.2f}'
            )
            print(f"Requisition #{requisition.requisition_id} successfully submitted with {items_created} items.")
            return redirect('staff_dashboard')
        
        except Employee.DoesNotExist:
            messages.error(request, 'Employee profile not found.')
            print("Employee profile not found. Redirecting to login.")
            return redirect('login')
        except Exception as e:
            logger.error(f"Error creating requisition: {str(e)}", exc_info=True)
            messages.error(request, f'Error creating requisition: {str(e)}')
            print(f"Error creating requisition: {str(e)}")
            return redirect('staff_dashboard')
    
    return redirect('staff_dashboard')
