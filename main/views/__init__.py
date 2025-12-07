from .auth_views import *
from .home_views import *
from .dashboard_views import *
from .staff_views import *
from .manager_views import *
from .inventory_views import *
from .PO_views import *
from .superadmin_views import *
from .document_views import *

from . import dashboard_views, staff_views, manager_views, inventory_views

# Export inventory_views module
__all__ = [
    'dashboard_views',
    'staff_views', 
    'manager_views',
    'inventory_views',
]
